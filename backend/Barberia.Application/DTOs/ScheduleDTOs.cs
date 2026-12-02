namespace Barberia.Application.DTOs;

public record WorkingHourDto(
    DayOfWeek DayOfWeek,
    bool IsActive,
    string StartTime,
    string EndTime,
    string? BreakStart,
    string? BreakEnd,
    decimal Price);

public record UpdateWorkingHourRequest(
    DayOfWeek DayOfWeek,
    bool IsActive,
    string StartTime,
    string EndTime,
    string? BreakStart,
    string? BreakEnd,
    decimal Price);

public record BlockedDateDto(Guid Id, DateOnly Date, string? Reason);
public record CreateBlockedDateRequest(DateOnly Date, string? Reason);

public record BlockedTimeSlotDto(Guid Id, DateOnly Date, string StartTime, string EndTime, string? Reason);
public record CreateBlockedTimeSlotRequest(DateOnly Date, string StartTime, string EndTime, string? Reason);

public record AppointmentSettingsDto(int SlotDurationMinutes);
public record UpdateAppointmentSettingsRequest(int SlotDurationMinutes);

public record DatePriceOverrideDto(Guid Id, DateOnly Date, decimal Price);
public record SetDatePriceOverrideRequest(DateOnly Date, decimal Price);
