using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class ScheduleService : IScheduleService
{
    private readonly BarberiaDbContext _db;

    public ScheduleService(BarberiaDbContext db)
    {
        _db = db;
    }

    public async Task<List<WorkingHourDto>> GetWorkingHoursAsync(Guid barberId)
    {
        var hours = await _db.WorkingHours.Where(w => w.BarberId == barberId).ToListAsync();
        return hours.OrderBy(h => (int)h.DayOfWeek).Select(ToDto).ToList();
    }

    public async Task<WorkingHourDto> UpdateWorkingHourAsync(Guid barberId, UpdateWorkingHourRequest request)
    {
        if (!TimeSpan.TryParse(request.StartTime, out var start) || !TimeSpan.TryParse(request.EndTime, out var end))
        {
            throw new AppointmentValidationException("Horario inválido.");
        }

        if (start >= end)
        {
            throw new AppointmentValidationException("La hora de inicio debe ser menor que la hora de finalización.");
        }

        TimeSpan? breakStart = null;
        TimeSpan? breakEnd = null;
        if (!string.IsNullOrWhiteSpace(request.BreakStart) && !string.IsNullOrWhiteSpace(request.BreakEnd))
        {
            if (!TimeSpan.TryParse(request.BreakStart, out var bs) || !TimeSpan.TryParse(request.BreakEnd, out var be) || bs >= be)
            {
                throw new AppointmentValidationException("Horario de descanso inválido.");
            }
            breakStart = bs;
            breakEnd = be;
        }

        var workingHour = await _db.WorkingHours.FirstOrDefaultAsync(w => w.BarberId == barberId && w.DayOfWeek == request.DayOfWeek);
        if (workingHour is null)
        {
            workingHour = new WorkingHour { BarberId = barberId, DayOfWeek = request.DayOfWeek };
            _db.WorkingHours.Add(workingHour);
        }

        if (request.Price < 0)
        {
            throw new AppointmentValidationException("El precio no puede ser negativo.");
        }

        workingHour.IsActive = request.IsActive;
        workingHour.StartTime = start;
        workingHour.EndTime = end;
        workingHour.BreakStart = breakStart;
        workingHour.BreakEnd = breakEnd;
        workingHour.Price = request.Price;

        await _db.SaveChangesAsync();

        return ToDto(workingHour);
    }

    public async Task<AppointmentSettingsDto> GetSettingsAsync(Guid barberId)
    {
        var settings = await _db.AppointmentSettings.FirstOrDefaultAsync(s => s.BarberId == barberId);
        return new AppointmentSettingsDto(settings?.SlotDurationMinutes ?? 30);
    }

    public async Task<AppointmentSettingsDto> UpdateSettingsAsync(Guid barberId, UpdateAppointmentSettingsRequest request)
    {
        if (request.SlotDurationMinutes is not (30 or 45 or 60))
        {
            throw new AppointmentValidationException("La duración de la cita debe ser 30, 45 o 60 minutos.");
        }

        var settings = await _db.AppointmentSettings.FirstOrDefaultAsync(s => s.BarberId == barberId);
        if (settings is null)
        {
            settings = new AppointmentSettings { BarberId = barberId };
            _db.AppointmentSettings.Add(settings);
        }

        settings.SlotDurationMinutes = request.SlotDurationMinutes;
        await _db.SaveChangesAsync();

        return new AppointmentSettingsDto(settings.SlotDurationMinutes);
    }

    public async Task<List<BlockedDateDto>> GetBlockedDatesAsync(Guid barberId)
    {
        var dates = await _db.BlockedDates.Where(b => b.BarberId == barberId).OrderBy(b => b.Date).ToListAsync();
        return dates.Select(b => new BlockedDateDto(b.Id, b.Date, b.Reason)).ToList();
    }

    public async Task<BlockedDateDto> AddBlockedDateAsync(Guid barberId, CreateBlockedDateRequest request)
    {
        var exists = await _db.BlockedDates.AnyAsync(b => b.BarberId == barberId && b.Date == request.Date);
        if (exists)
        {
            throw new AppointmentValidationException("Esa fecha ya está bloqueada.");
        }

        var blockedDate = new BlockedDate { BarberId = barberId, Date = request.Date, Reason = request.Reason };
        _db.BlockedDates.Add(blockedDate);
        await _db.SaveChangesAsync();

        return new BlockedDateDto(blockedDate.Id, blockedDate.Date, blockedDate.Reason);
    }

    public async Task RemoveBlockedDateAsync(Guid barberId, Guid id)
    {
        var blockedDate = await _db.BlockedDates.FirstOrDefaultAsync(b => b.Id == id && b.BarberId == barberId);
        if (blockedDate is null) return;

        _db.BlockedDates.Remove(blockedDate);
        await _db.SaveChangesAsync();
    }

    public async Task<List<BlockedTimeSlotDto>> GetBlockedTimeSlotsAsync(Guid barberId)
    {
        var slots = await _db.BlockedTimeSlots
            .Where(b => b.BarberId == barberId)
            .OrderBy(b => b.Date).ThenBy(b => b.StartTime)
            .ToListAsync();
        return slots.Select(ToDto).ToList();
    }

    public async Task<BlockedTimeSlotDto> AddBlockedTimeSlotAsync(Guid barberId, CreateBlockedTimeSlotRequest request)
    {
        if (!TimeSpan.TryParse(request.StartTime, out var start) || !TimeSpan.TryParse(request.EndTime, out var end) || start >= end)
        {
            throw new AppointmentValidationException("Horario inválido.");
        }

        var slot = new BlockedTimeSlot
        {
            BarberId = barberId,
            Date = request.Date,
            StartTime = start,
            EndTime = end,
            Reason = request.Reason
        };

        _db.BlockedTimeSlots.Add(slot);
        await _db.SaveChangesAsync();

        return ToDto(slot);
    }

    public async Task RemoveBlockedTimeSlotAsync(Guid barberId, Guid id)
    {
        var slot = await _db.BlockedTimeSlots.FirstOrDefaultAsync(s => s.Id == id && s.BarberId == barberId);
        if (slot is null) return;

        _db.BlockedTimeSlots.Remove(slot);
        await _db.SaveChangesAsync();
    }

    public async Task<List<DatePriceOverrideDto>> GetDatePriceOverridesAsync(Guid barberId)
    {
        var overrides = await _db.DatePriceOverrides
            .Where(p => p.BarberId == barberId)
            .OrderBy(p => p.Date)
            .ToListAsync();
        return overrides.Select(p => new DatePriceOverrideDto(p.Id, p.Date, p.Price)).ToList();
    }

    public async Task<DatePriceOverrideDto> SetDatePriceOverrideAsync(Guid barberId, SetDatePriceOverrideRequest request)
    {
        if (request.Price < 0)
        {
            throw new AppointmentValidationException("El precio no puede ser negativo.");
        }

        var existing = await _db.DatePriceOverrides.FirstOrDefaultAsync(p => p.BarberId == barberId && p.Date == request.Date);
        if (existing is null)
        {
            existing = new DatePriceOverride { BarberId = barberId, Date = request.Date, Price = request.Price };
            _db.DatePriceOverrides.Add(existing);
        }
        else
        {
            existing.Price = request.Price;
        }

        await _db.SaveChangesAsync();
        return new DatePriceOverrideDto(existing.Id, existing.Date, existing.Price);
    }

    public async Task RemoveDatePriceOverrideAsync(Guid barberId, Guid id)
    {
        var existing = await _db.DatePriceOverrides.FirstOrDefaultAsync(p => p.Id == id && p.BarberId == barberId);
        if (existing is null) return;

        _db.DatePriceOverrides.Remove(existing);
        await _db.SaveChangesAsync();
    }

    private static WorkingHourDto ToDto(WorkingHour w) => new(
        w.DayOfWeek,
        w.IsActive,
        w.StartTime.ToString(@"hh\:mm"),
        w.EndTime.ToString(@"hh\:mm"),
        w.BreakStart?.ToString(@"hh\:mm"),
        w.BreakEnd?.ToString(@"hh\:mm"),
        w.Price);

    private static BlockedTimeSlotDto ToDto(BlockedTimeSlot b) => new(
        b.Id, b.Date, b.StartTime.ToString(@"hh\:mm"), b.EndTime.ToString(@"hh\:mm"), b.Reason);
}
