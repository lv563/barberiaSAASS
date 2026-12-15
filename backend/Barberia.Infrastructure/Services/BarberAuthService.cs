using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.RegularExpressions;
using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class BarberAuthService : IBarberAuthService
{
    private readonly BarberiaDbContext _db;
    private readonly JwtTokenFactory _tokenFactory;

    public BarberAuthService(BarberiaDbContext db, JwtTokenFactory tokenFactory)
    {
        _db = db;
        _tokenFactory = tokenFactory;
    }

    public async Task<RegisterBarberResponse> RegisterAsync(RegisterBarberRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.BusinessName))
        {
            throw new AppointmentValidationException("El nombre del negocio es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(request.Username) || request.Username.Trim().Length < 3)
        {
            throw new AppointmentValidationException("El usuario debe tener al menos 3 caracteres.");
        }

        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 6)
        {
            throw new AppointmentValidationException("La contraseña debe tener al menos 6 caracteres.");
        }

        var username = request.Username.Trim();
        var usernameTaken = await _db.Barbers.AnyAsync(b => b.Username == username);
        if (usernameTaken)
        {
            throw new AppointmentValidationException("Ese usuario ya está en uso.");
        }

        var slug = await GenerateUniqueSlugAsync(request.BusinessName);

        var barber = new Barber
        {
            BusinessName = request.BusinessName.Trim(),
            Slug = slug,
            Username = username,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            Status = BarberStatus.Pending
        };

        _db.Barbers.Add(barber);
        await _db.SaveChangesAsync();

        return new RegisterBarberResponse("Tu cuenta fue creada y está pendiente de aprobación. Te avisaremos cuando puedas iniciar sesión.");
    }

    public async Task<BarberLoginResponse?> LoginAsync(BarberLoginRequest request)
    {
        var barber = await _db.Barbers.FirstOrDefaultAsync(b => b.Username == request.Username);
        if (barber is null)
        {
            return null;
        }

        if (barber.Status == BarberStatus.Pending)
        {
            throw new AppointmentValidationException("Tu cuenta todavía está pendiente de aprobación.");
        }

        if (barber.Status == BarberStatus.Disabled)
        {
            throw new AppointmentValidationException("Tu acceso fue deshabilitado. Contacta al administrador.");
        }

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, barber.Id.ToString()),
            new Claim(ClaimTypes.Name, barber.Username),
            new Claim(ClaimTypes.Role, AppRoles.Barber),
            new Claim(AppClaimTypes.BarberId, barber.Id.ToString())
        };

        var (token, expiresAt) = _tokenFactory.CreateToken(claims);

        return new BarberLoginResponse(token, barber.Username, barber.BusinessName, barber.Slug, expiresAt);
    }

    public async Task<List<AvailableBarberUserDto>> GetAvailableUsersAsync()
    {
        return await _db.Barbers
            .Where(b => b.Status == BarberStatus.Approved)
            .OrderBy(b => b.BusinessName)
            .Select(b => new AvailableBarberUserDto(b.Username, b.BusinessName))
            .ToListAsync();
    }

    private async Task<string> GenerateUniqueSlugAsync(string businessName)
    {
        var baseSlug = Slugify(businessName);
        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = "barberia";
        }

        var slug = baseSlug;
        var suffix = 1;
        while (await _db.Barbers.AnyAsync(b => b.Slug == slug))
        {
            suffix++;
            slug = $"{baseSlug}-{suffix}";
        }

        return slug;
    }

    private static string Slugify(string value)
    {
        var normalized = value.Trim().ToLowerInvariant();
        normalized = Regex.Replace(normalized, "[áàäâ]", "a");
        normalized = Regex.Replace(normalized, "[éèëê]", "e");
        normalized = Regex.Replace(normalized, "[íìïî]", "i");
        normalized = Regex.Replace(normalized, "[óòöô]", "o");
        normalized = Regex.Replace(normalized, "[úùüû]", "u");
        normalized = Regex.Replace(normalized, "ñ", "n");
        normalized = Regex.Replace(normalized, "[^a-z0-9]+", "-");
        return normalized.Trim('-');
    }
}
