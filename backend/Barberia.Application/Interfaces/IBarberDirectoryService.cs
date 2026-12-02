namespace Barberia.Application.Interfaces;

public record PublicBarberInfo(Guid Id, string BusinessName, string Slug);

public interface IBarberDirectoryService
{
    // Null when the slug doesn't exist or the barber isn't Approved — the public booking page must not work otherwise.
    Task<PublicBarberInfo?> ResolveApprovedBySlugAsync(string slug);
}
