namespace Barberia.Application.DTOs;

public record ClientDto(
    Guid? Id,
    string Name,
    string Phone,
    bool IsTrial,
    DateOnly? LastPaymentDate,
    string? Notes,
    int AppointmentCount,
    DateOnly? LastAppointmentDate);

public record UpdateClientRequest(string Phone, string Name, bool IsTrial, DateOnly? LastPaymentDate, string? Notes);
