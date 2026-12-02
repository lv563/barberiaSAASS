using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Http;

namespace Barberia.Infrastructure.Services;

public class CurrentBarberAccessor : ICurrentBarberAccessor
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentBarberAccessor(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid BarberId
    {
        get
        {
            var value = _httpContextAccessor.HttpContext?.User.FindFirst(AppClaimTypes.BarberId)?.Value;
            if (value is null || !Guid.TryParse(value, out var id))
            {
                throw new InvalidOperationException("No hay un barbero autenticado en la solicitud actual.");
            }
            return id;
        }
    }
}
