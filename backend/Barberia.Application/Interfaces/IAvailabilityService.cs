using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface IAvailabilityService
{
    Task<DayAvailabilityDto> GetAvailabilityForDateAsync(Guid barberId, DateOnly date);
    Task<List<MonthAvailabilityDto>> GetAvailabilityForMonthAsync(Guid barberId, int year, int month);
}
