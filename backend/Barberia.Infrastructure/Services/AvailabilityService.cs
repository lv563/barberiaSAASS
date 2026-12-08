using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class AvailabilityService : IAvailabilityService
{
    private readonly BarberiaDbContext _db;
    private readonly IClock _clock;

    public AvailabilityService(BarberiaDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    // Clients can only book through the end of the active week (Sunday); the window
    // reopens for the following week once Sunday passes. Keep in sync with AppointmentService.
    public static DateOnly GetBookingWindowEnd(DateOnly today)
        => today.AddDays((7 - (int)today.DayOfWeek) % 7);

    public async Task<DayAvailabilityDto> GetAvailabilityForDateAsync(Guid barberId, DateOnly date)
    {
        var today = _clock.Today;
        if (date < today || date > GetBookingWindowEnd(today))
        {
            return new DayAvailabilityDto(date, false, new List<AvailableSlotDto>(), 0);
        }

        var workingHour = await _db.WorkingHours
            .FirstOrDefaultAsync(w => w.BarberId == barberId && w.DayOfWeek == date.DayOfWeek);

        if (workingHour is null || !workingHour.IsActive)
        {
            return new DayAvailabilityDto(date, false, new List<AvailableSlotDto>(), 0);
        }

        var price = await GetPriceForDateAsync(barberId, date, workingHour.Price);

        var isBlockedDate = await _db.BlockedDates.AnyAsync(b => b.BarberId == barberId && b.Date == date);
        if (isBlockedDate)
        {
            return new DayAvailabilityDto(date, false, new List<AvailableSlotDto>(), price);
        }

        var settings = await _db.AppointmentSettings.FirstOrDefaultAsync(s => s.BarberId == barberId);
        var slotDuration = TimeSpan.FromMinutes(settings?.SlotDurationMinutes ?? 30);

        var blockedSlots = await _db.BlockedTimeSlots
            .Where(b => b.BarberId == barberId && b.Date == date)
            .ToListAsync();

        var activeAppointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.Date == date && a.Status != AppointmentStatus.Cancelled)
            .ToListAsync();

        var slots = GenerateSlots(workingHour, slotDuration);

        var isToday = date == today;
        var nowTime = _clock.Now.TimeOfDay;

        var availableSlots = slots.Where(slot =>
        {
            if (isToday && slot.Start <= nowTime)
            {
                return false;
            }

            var overlapsBreak = workingHour.BreakStart is not null && workingHour.BreakEnd is not null &&
                                 Overlaps(slot.Start, slot.End, workingHour.BreakStart.Value, workingHour.BreakEnd.Value);

            var overlapsBlockedSlot = blockedSlots.Any(b => Overlaps(slot.Start, slot.End, b.StartTime, b.EndTime));

            var overlapsAppointment = activeAppointments.Any(a => Overlaps(slot.Start, slot.End, a.StartTime, a.EndTime));

            return !overlapsBreak && !overlapsBlockedSlot && !overlapsAppointment;
        })
        .Select(slot => new AvailableSlotDto(Format(slot.Start), Format(slot.End)))
        .ToList();

        return new DayAvailabilityDto(date, availableSlots.Count > 0, availableSlots, price);
    }

    public async Task<List<MonthAvailabilityDto>> GetAvailabilityForMonthAsync(Guid barberId, int year, int month)
    {
        var daysInMonth = DateTime.DaysInMonth(year, month);
        var result = new List<MonthAvailabilityDto>();

        var workingHours = await _db.WorkingHours.Where(w => w.BarberId == barberId).ToListAsync();
        var blockedDates = await _db.BlockedDates
            .Where(b => b.BarberId == barberId && b.Date.Year == year && b.Date.Month == month)
            .Select(b => b.Date)
            .ToListAsync();
        var priceOverrides = await _db.DatePriceOverrides
            .Where(p => p.BarberId == barberId && p.Date.Year == year && p.Date.Month == month)
            .ToDictionaryAsync(p => p.Date, p => p.Price);
        var today = _clock.Today;
        var windowEnd = GetBookingWindowEnd(today);

        for (var day = 1; day <= daysInMonth; day++)
        {
            var date = new DateOnly(year, month, day);
            var workingHour = workingHours.FirstOrDefault(w => w.DayOfWeek == date.DayOfWeek);

            var isAvailable = date >= today
                               && date <= windowEnd
                               && workingHour is { IsActive: true }
                               && !blockedDates.Contains(date);

            var price = priceOverrides.TryGetValue(date, out var overridePrice) ? overridePrice : workingHour?.Price ?? 0;

            result.Add(new MonthAvailabilityDto(date, isAvailable, isAvailable, price));
        }

        return result;
    }

    private async Task<decimal> GetPriceForDateAsync(Guid barberId, DateOnly date, decimal defaultPrice)
    {
        var priceOverride = await _db.DatePriceOverrides.FirstOrDefaultAsync(p => p.BarberId == barberId && p.Date == date);
        return priceOverride?.Price ?? defaultPrice;
    }

    private static List<(TimeSpan Start, TimeSpan End)> GenerateSlots(WorkingHour workingHour, TimeSpan slotDuration)
    {
        var slots = new List<(TimeSpan Start, TimeSpan End)>();
        var cursor = workingHour.StartTime;

        while (cursor + slotDuration <= workingHour.EndTime)
        {
            slots.Add((cursor, cursor + slotDuration));
            cursor += slotDuration;
        }

        return slots;
    }

    private static bool Overlaps(TimeSpan startA, TimeSpan endA, TimeSpan startB, TimeSpan endB)
        => startA < endB && startB < endA;

    private static string Format(TimeSpan time) => time.ToString(@"hh\:mm");
}
