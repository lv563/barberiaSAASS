using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface ISuperAdminService
{
    Task<List<BarberSummaryDto>> GetBarbersAsync();
    Task ApproveBarberAsync(Guid barberId);
    Task DisableBarberAsync(Guid barberId);
    Task EnableBarberAsync(Guid barberId);
}
