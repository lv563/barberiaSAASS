using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public class AppointmentConflictException : Exception
{
    public AppointmentConflictException(string message) : base(message) { }
}

public class AppointmentValidationException : Exception
{
    public AppointmentValidationException(string message) : base(message) { }
}

public interface IAppointmentService
{
    Task<AppointmentDto> CreateAppointmentAsync(Guid barberId, CreateAppointmentRequest request, bool enforceBookingWindow = true);
    Task<List<AppointmentDto>> GetAppointmentsAsync(Guid barberId, string? customerName, DateOnly? date);
    Task<List<AppointmentDto>> GetUpcomingAppointmentsAsync(Guid barberId);
    Task<List<AppointmentDto>> GetOverdueAppointmentsAsync(Guid barberId);
    Task CancelAppointmentAsync(Guid barberId, Guid id);
    Task CompleteAppointmentAsync(Guid barberId, Guid id);
    Task<AppointmentDto> RescheduleAppointmentAsync(Guid barberId, Guid id, RescheduleAppointmentRequest request);
    Task<AppointmentStatsDto> GetStatsAsync(Guid barberId);
}

public record AppointmentStatsDto(
    int Total,
    int Pending,
    int Completed,
    int Cancelled,
    List<AppointmentDto> TodayAppointments);
