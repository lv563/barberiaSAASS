namespace Barberia.Application.Interfaces;

// Resolves the authenticated barber (tenant) making the current request, from the JWT claims.
public interface ICurrentBarberAccessor
{
    Guid BarberId { get; }
}
