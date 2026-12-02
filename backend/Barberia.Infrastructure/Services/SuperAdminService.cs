using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class SuperAdminService : ISuperAdminService
{
    private readonly BarberiaDbContext _db;

    public SuperAdminService(BarberiaDbContext db)
    {
        _db = db;
    }

    public async Task<List<BarberSummaryDto>> GetBarbersAsync()
    {
        var barbers = await _db.Barbers.OrderByDescending(b => b.CreatedAt).ToListAsync();
        return barbers.Select(ToDto).ToList();
    }

    public async Task ApproveBarberAsync(Guid barberId)
    {
        var barber = await GetRequiredAsync(barberId);
        barber.Status = BarberStatus.Approved;
        await _db.SaveChangesAsync();
    }

    public async Task DisableBarberAsync(Guid barberId)
    {
        var barber = await GetRequiredAsync(barberId);
        barber.Status = BarberStatus.Disabled;
        await _db.SaveChangesAsync();
    }

    public async Task EnableBarberAsync(Guid barberId)
    {
        var barber = await GetRequiredAsync(barberId);
        barber.Status = BarberStatus.Approved;
        await _db.SaveChangesAsync();
    }

    private async Task<Domain.Entities.Barber> GetRequiredAsync(Guid barberId)
    {
        var barber = await _db.Barbers.FirstOrDefaultAsync(b => b.Id == barberId);
        if (barber is null)
        {
            throw new AppointmentValidationException("El barbero no existe.");
        }
        return barber;
    }

    private static BarberSummaryDto ToDto(Domain.Entities.Barber b) => new(
        b.Id, b.BusinessName, b.Slug, b.Username, b.Email, b.Status, b.CreatedAt);
}
