using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Barberia.Infrastructure.Services;

public class AppointmentService : IAppointmentService
{
    private readonly BarberiaDbContext _db;
    private readonly IClock _clock;
    private readonly IAvailabilityService _availabilityService;
    private readonly IEmailService _emailService;

    public AppointmentService(
        BarberiaDbContext db,
        IClock clock,
        IAvailabilityService availabilityService,
        IEmailService emailService)
    {
        _db = db;
        _clock = clock;
        _availabilityService = availabilityService;
        _emailService = emailService;
    }

    public async Task<AppointmentDto> CreateAppointmentAsync(Guid barberId, CreateAppointmentRequest request, bool enforceBookingWindow = true)
    {
        if (string.IsNullOrWhiteSpace(request.CustomerName))
        {
            throw new AppointmentValidationException("El nombre del cliente es obligatorio.");
        }

        if (enforceBookingWindow && string.IsNullOrWhiteSpace(request.CustomerPhone))
        {
            throw new AppointmentValidationException("El teléfono del cliente es obligatorio.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            throw new AppointmentValidationException("Hora de inicio inválida.");
        }

        var today = _clock.Today;
        if (request.Date < today)
        {
            throw new AppointmentValidationException("No se pueden reservar fechas pasadas.");
        }

        if (enforceBookingWindow && request.Date > AvailabilityService.GetBookingWindowEnd(today))
        {
            throw new AppointmentValidationException("Solo se puede reservar dentro de la semana activa.");
        }

        var workingHour = await _db.WorkingHours
            .FirstOrDefaultAsync(w => w.BarberId == barberId && w.DayOfWeek == request.Date.DayOfWeek);

        if (workingHour is null || !workingHour.IsActive)
        {
            throw new AppointmentValidationException("El barbero no trabaja ese día.");
        }

        var isBlockedDate = await _db.BlockedDates.AnyAsync(b => b.BarberId == barberId && b.Date == request.Date);
        if (isBlockedDate)
        {
            throw new AppointmentValidationException("Esa fecha no está disponible.");
        }

        var settings = await _db.AppointmentSettings.FirstOrDefaultAsync(s => s.BarberId == barberId);
        var slotDuration = TimeSpan.FromMinutes(settings?.SlotDurationMinutes ?? 30);
        var endTime = startTime + slotDuration;

        if (startTime < workingHour.StartTime || endTime > workingHour.EndTime)
        {
            throw new AppointmentValidationException("El horario seleccionado está fuera del horario laboral.");
        }

        if (request.Date == today && startTime <= _clock.Now.TimeOfDay)
        {
            throw new AppointmentValidationException("No se pueden reservar horarios pasados.");
        }

        if (workingHour.BreakStart is not null && workingHour.BreakEnd is not null &&
            Overlaps(startTime, endTime, workingHour.BreakStart.Value, workingHour.BreakEnd.Value))
        {
            throw new AppointmentValidationException("Ese horario corresponde a un descanso del barbero.");
        }

        var blockedSlots = await _db.BlockedTimeSlots.Where(b => b.BarberId == barberId && b.Date == request.Date).ToListAsync();
        if (blockedSlots.Any(b => Overlaps(startTime, endTime, b.StartTime, b.EndTime)))
        {
            throw new AppointmentValidationException("Ese horario está bloqueado.");
        }

        var activeAppointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Date == request.Date && a.Status != AppointmentStatus.Cancelled)
            .ToListAsync();
        if (activeAppointments.Any(a => Overlaps(startTime, endTime, a.StartTime, a.EndTime)))
        {
            throw new AppointmentConflictException("Ese horario ya fue reservado.");
        }

        if (enforceBookingWindow)
        {
            var normalizedPhone = request.CustomerPhone!.Trim();
            if (activeAppointments.Any(a => a.CustomerPhone.Trim() == normalizedPhone))
            {
                throw new AppointmentValidationException("Ya tienes una cita reservada para este día.");
            }
        }

        if (request.Price is < 0)
        {
            throw new AppointmentValidationException("El precio no puede ser negativo.");
        }

        decimal price;
        if (request.Price is { } explicitPrice)
        {
            price = explicitPrice;
        }
        else
        {
            var priceOverride = await _db.DatePriceOverrides
                .FirstOrDefaultAsync(p => p.BarberId == barberId && p.Date == request.Date);
            price = priceOverride?.Price ?? workingHour.Price;
        }

        var appointment = new Appointment
        {
            BarberId = barberId,
            CustomerName = request.CustomerName.Trim(),
            CustomerPhone = request.CustomerPhone?.Trim() ?? string.Empty,
            Date = request.Date,
            StartTime = startTime,
            EndTime = endTime,
            Status = AppointmentStatus.Pending,
            Price = price
        };

        _db.Appointments.Add(appointment);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            // Guards against a race between the check above and the insert (DB-level unique index).
            throw new AppointmentConflictException("Ese horario ya fue reservado.");
        }

        await _emailService.SendNewAppointmentNotificationAsync(appointment.CustomerName, appointment.CustomerPhone, appointment.Date, appointment.StartTime);

        return ToDto(appointment);
    }

    public async Task<List<AppointmentDto>> GetAppointmentsAsync(Guid barberId, string? customerName, DateOnly? date)
    {
        var query = _db.Appointments.Where(a => a.BarberId == barberId);

        if (!string.IsNullOrWhiteSpace(customerName))
        {
            query = query.Where(a => a.CustomerName.Contains(customerName));
        }

        if (date is not null)
        {
            query = query.Where(a => a.Date == date);
        }

        var appointments = await query
            .OrderByDescending(a => a.Date)
            .ThenBy(a => a.StartTime)
            .ToListAsync();

        return appointments.Select(ToDto).ToList();
    }

    public async Task<List<AppointmentDto>> GetUpcomingAppointmentsAsync(Guid barberId)
    {
        var today = _clock.Today;
        var nowTime = _clock.Now.TimeOfDay;

        var appointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Status == AppointmentStatus.Pending &&
                        (a.Date > today || (a.Date == today && a.StartTime >= nowTime)))
            .OrderBy(a => a.Date)
            .ThenBy(a => a.StartTime)
            .Take(20)
            .ToListAsync();

        return appointments.Select(ToDto).ToList();
    }

    public async Task<List<AppointmentDto>> GetOverdueAppointmentsAsync(Guid barberId)
    {
        var today = _clock.Today;

        var appointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Status == AppointmentStatus.Pending && a.Date < today)
            .OrderBy(a => a.Date)
            .ThenBy(a => a.StartTime)
            .ToListAsync();

        return appointments.Select(ToDto).ToList();
    }

    public async Task CancelAppointmentAsync(Guid barberId, Guid id)
    {
        var appointment = await _db.Appointments.FirstOrDefaultAsync(a => a.Id == id && a.BarberId == barberId);
        if (appointment is null)
        {
            throw new AppointmentValidationException("La cita no existe.");
        }

        appointment.Status = AppointmentStatus.Cancelled;
        await _db.SaveChangesAsync();
    }

    public async Task CompleteAppointmentAsync(Guid barberId, Guid id)
    {
        var appointment = await _db.Appointments.FirstOrDefaultAsync(a => a.Id == id && a.BarberId == barberId);
        if (appointment is null)
        {
            throw new AppointmentValidationException("La cita no existe.");
        }

        appointment.Status = AppointmentStatus.Completed;
        await _db.SaveChangesAsync();
    }

    public async Task<AppointmentDto> RescheduleAppointmentAsync(Guid barberId, Guid id, RescheduleAppointmentRequest request)
    {
        var appointment = await _db.Appointments.FirstOrDefaultAsync(a => a.Id == id && a.BarberId == barberId);
        if (appointment is null)
        {
            throw new AppointmentValidationException("La cita no existe.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            throw new AppointmentValidationException("Hora de inicio inválida.");
        }

        var today = _clock.Today;
        if (request.Date < today)
        {
            throw new AppointmentValidationException("No se pueden reasignar a fechas pasadas.");
        }

        var workingHour = await _db.WorkingHours
            .FirstOrDefaultAsync(w => w.BarberId == barberId && w.DayOfWeek == request.Date.DayOfWeek);
        if (workingHour is null || !workingHour.IsActive)
        {
            throw new AppointmentValidationException("El barbero no trabaja ese día.");
        }

        var isBlockedDate = await _db.BlockedDates.AnyAsync(b => b.BarberId == barberId && b.Date == request.Date);
        if (isBlockedDate)
        {
            throw new AppointmentValidationException("Esa fecha no está disponible.");
        }

        var settings = await _db.AppointmentSettings.FirstOrDefaultAsync(s => s.BarberId == barberId);
        var slotDuration = TimeSpan.FromMinutes(settings?.SlotDurationMinutes ?? 30);
        var endTime = startTime + slotDuration;

        if (startTime < workingHour.StartTime || endTime > workingHour.EndTime)
        {
            throw new AppointmentValidationException("El horario seleccionado está fuera del horario laboral.");
        }

        if (request.Date == today && startTime <= _clock.Now.TimeOfDay)
        {
            throw new AppointmentValidationException("No se pueden reservar horarios pasados.");
        }

        if (workingHour.BreakStart is not null && workingHour.BreakEnd is not null &&
            Overlaps(startTime, endTime, workingHour.BreakStart.Value, workingHour.BreakEnd.Value))
        {
            throw new AppointmentValidationException("Ese horario corresponde a un descanso del barbero.");
        }

        var blockedSlots = await _db.BlockedTimeSlots.Where(b => b.BarberId == barberId && b.Date == request.Date).ToListAsync();
        if (blockedSlots.Any(b => Overlaps(startTime, endTime, b.StartTime, b.EndTime)))
        {
            throw new AppointmentValidationException("Ese horario está bloqueado.");
        }

        var activeAppointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Id != id && a.Date == request.Date && a.Status != AppointmentStatus.Cancelled)
            .ToListAsync();
        if (activeAppointments.Any(a => Overlaps(startTime, endTime, a.StartTime, a.EndTime)))
        {
            throw new AppointmentConflictException("Ese horario ya fue reservado.");
        }

        appointment.Date = request.Date;
        appointment.StartTime = startTime;
        appointment.EndTime = endTime;
        appointment.Status = AppointmentStatus.Pending;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            throw new AppointmentConflictException("Ese horario ya fue reservado.");
        }

        return ToDto(appointment);
    }

    public async Task<AppointmentStatsDto> GetStatsAsync(Guid barberId)
    {
        var today = _clock.Today;

        var total = await _db.Appointments.CountAsync(a => a.BarberId == barberId);
        var pending = await _db.Appointments.CountAsync(a => a.BarberId == barberId && a.Status == AppointmentStatus.Pending);
        var completed = await _db.Appointments.CountAsync(a => a.BarberId == barberId && a.Status == AppointmentStatus.Completed);
        var cancelled = await _db.Appointments.CountAsync(a => a.BarberId == barberId && a.Status == AppointmentStatus.Cancelled);

        var todayAppointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Date == today && a.Status != AppointmentStatus.Cancelled)
            .OrderBy(a => a.StartTime)
            .ToListAsync();

        return new AppointmentStatsDto(total, pending, completed, cancelled, todayAppointments.Select(ToDto).ToList());
    }

    private static bool Overlaps(TimeSpan startA, TimeSpan endA, TimeSpan startB, TimeSpan endB)
        => startA < endB && startB < endA;

    private static bool TryParseTime(string value, out TimeSpan time) => TimeSpan.TryParse(value, out time);

    private static bool IsUniqueViolation(DbUpdateException ex)
        => ex.InnerException is PostgresException { SqlState: "23505" };

    private static AppointmentDto ToDto(Appointment a) => new(
        a.Id,
        a.CustomerName,
        a.CustomerPhone,
        a.Date,
        a.StartTime.ToString(@"hh\:mm"),
        a.EndTime.ToString(@"hh\:mm"),
        a.Status,
        a.Price,
        a.CreatedAt);
}
