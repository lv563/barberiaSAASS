using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly BarberiaDbContext _db;
    private readonly JwtTokenFactory _tokenFactory;

    public AuthService(BarberiaDbContext db, JwtTokenFactory tokenFactory)
    {
        _db = db;
        _tokenFactory = tokenFactory;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request)
    {
        var user = await _db.AdminUsers.FirstOrDefaultAsync(u => u.Username == request.Username);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return null;
        }

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, AppRoles.SuperAdmin)
        };

        var (token, expiresAt) = _tokenFactory.CreateToken(claims);

        return new LoginResponse(token, user.Username, expiresAt);
    }
}
