using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface ISuperAdminService
{
    Task<List<BarberSummaryDto>> GetBarbersAsync();
    Task<PlatformOverviewDto> GetOverviewAsync();
    Task ApproveBarberAsync(Guid barberId);
    Task DisableBarberAsync(Guid barberId);
    Task EnableBarberAsync(Guid barberId);
    Task<BarberSummaryDto> UpdateSubscriptionAsync(Guid barberId, UpdateSubscriptionRequest request);
    Task ResetPasswordAsync(Guid barberId, ResetBarberPasswordRequest request);
}
