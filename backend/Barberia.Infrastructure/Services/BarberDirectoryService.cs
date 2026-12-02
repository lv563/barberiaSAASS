using Barberia.Application.Interfaces;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class BarberDirectoryService : IBarberDirectoryService
{
    private readonly BarberiaDbContext _db;

    public BarberDirectoryService(BarberiaDbContext db)
    {
        _db = db;
    }

    public async Task<PublicBarberInfo?> ResolveApprovedBySlugAsync(string slug)
    {
        var barber = await _db.Barbers.FirstOrDefaultAsync(b => b.Slug == slug && b.Status == BarberStatus.Approved);
        return barber is null ? null : new PublicBarberInfo(barber.Id, barber.BusinessName, barber.Slug);
    }
}
