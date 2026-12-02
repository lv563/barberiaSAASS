using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface IScheduleService
{
    Task<List<WorkingHourDto>> GetWorkingHoursAsync(Guid barberId);
    Task<WorkingHourDto> UpdateWorkingHourAsync(Guid barberId, UpdateWorkingHourRequest request);

    Task<AppointmentSettingsDto> GetSettingsAsync(Guid barberId);
    Task<AppointmentSettingsDto> UpdateSettingsAsync(Guid barberId, UpdateAppointmentSettingsRequest request);

    Task<List<BlockedDateDto>> GetBlockedDatesAsync(Guid barberId);
    Task<BlockedDateDto> AddBlockedDateAsync(Guid barberId, CreateBlockedDateRequest request);
    Task RemoveBlockedDateAsync(Guid barberId, Guid id);

    Task<List<BlockedTimeSlotDto>> GetBlockedTimeSlotsAsync(Guid barberId);
    Task<BlockedTimeSlotDto> AddBlockedTimeSlotAsync(Guid barberId, CreateBlockedTimeSlotRequest request);
    Task RemoveBlockedTimeSlotAsync(Guid barberId, Guid id);

    Task<List<DatePriceOverrideDto>> GetDatePriceOverridesAsync(Guid barberId);
    Task<DatePriceOverrideDto> SetDatePriceOverrideAsync(Guid barberId, SetDatePriceOverrideRequest request);
    Task RemoveDatePriceOverrideAsync(Guid barberId, Guid id);
}
