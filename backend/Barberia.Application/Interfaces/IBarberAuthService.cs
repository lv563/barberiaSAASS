using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface IBarberAuthService
{
    Task<RegisterBarberResponse> RegisterAsync(RegisterBarberRequest request);
    Task<BarberLoginResponse?> LoginAsync(BarberLoginRequest request);
    Task<List<AvailableBarberUserDto>> GetAvailableUsersAsync();
}
