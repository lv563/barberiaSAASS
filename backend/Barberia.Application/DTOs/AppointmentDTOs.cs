using Barberia.Domain.Enums;

namespace Barberia.Application.DTOs;

public record CreateAppointmentRequest(string CustomerName, string? CustomerPhone, DateOnly Date, string StartTime, decimal? Price = null);

public record RescheduleAppointmentRequest(DateOnly Date, string StartTime);

public record AppointmentDto(
    Guid Id,
    string CustomerName,
    string CustomerPhone,
    DateOnly Date,
    string StartTime,
    string EndTime,
    AppointmentStatus Status,
    decimal Price,
    DateTime CreatedAt);
