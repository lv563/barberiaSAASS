using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface ICustomerService
{
    Task<List<ClientDto>> GetClientsAsync(Guid barberId);
    Task<List<AppointmentDto>> GetClientAppointmentsAsync(Guid barberId, string phone);
    Task<ClientDto> UpsertClientAsync(Guid barberId, UpdateClientRequest request);
}
