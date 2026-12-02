namespace Barberia.Application.DTOs;

public record AvailableSlotDto(string StartTime, string EndTime);

public record DayAvailabilityDto(DateOnly Date, bool IsAvailable, List<AvailableSlotDto> Slots);

public record MonthAvailabilityDto(DateOnly Date, bool IsAvailable, bool HasAnySlot);
