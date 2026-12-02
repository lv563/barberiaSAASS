using Barberia.Application.DTOs;

namespace Barberia.Application.Interfaces;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request);
}
