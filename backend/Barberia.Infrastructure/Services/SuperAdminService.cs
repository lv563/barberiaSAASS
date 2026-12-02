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

        var appointmentStats = await _db.Appointments
            .GroupBy(a => a.BarberId)
            .Select(g => new
            {
                BarberId = g.Key,
                Count = g.Count(),
                Revenue = g.Where(a => a.Status == AppointmentStatus.Completed).Sum(a => a.Price),
                LastActivity = g.Max(a => a.CreatedAt)
            })
            .ToDictionaryAsync(x => x.BarberId);

        var clientCounts = await _db.Appointments
            .GroupBy(a => a.BarberId)
            .Select(g => new { BarberId = g.Key, Count = g.Select(a => a.CustomerPhone).Distinct().Count() })
            .ToDictionaryAsync(x => x.BarberId, x => x.Count);

        return barbers.Select(b =>
        {
            appointmentStats.TryGetValue(b.Id, out var stats);
            clientCounts.TryGetValue(b.Id, out var clientCount);
            return ToDto(b, clientCount, stats?.Count ?? 0, stats?.Revenue ?? 0m, stats?.LastActivity);
        }).ToList();
    }

    public async Task<PlatformOverviewDto> GetOverviewAsync()
    {
        var barbers = await _db.Barbers.ToListAsync();
        var totalAppointments = await _db.Appointments.CountAsync();
        var totalRevenue = await _db.Appointments
            .Where(a => a.Status == AppointmentStatus.Completed)
            .SumAsync(a => a.Price);

        return new PlatformOverviewDto(
            barbers.Count,
            barbers.Count(b => b.Status == BarberStatus.Pending),
            barbers.Count(b => b.Status == BarberStatus.Approved),
            barbers.Count(b => b.Status == BarberStatus.Disabled),
            barbers.Count(b => b.IsOnTrial),
            totalAppointments,
            totalRevenue);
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

    public async Task<BarberSummaryDto> UpdateSubscriptionAsync(Guid barberId, UpdateSubscriptionRequest request)
    {
        var barber = await GetRequiredAsync(barberId);
        barber.IsOnTrial = request.IsOnTrial;
        barber.SubscriptionDueDate = request.SubscriptionDueDate;
        await _db.SaveChangesAsync();

        var appointments = await _db.Appointments.Where(a => a.BarberId == barberId).ToListAsync();
        var clientCount = appointments.Select(a => a.CustomerPhone).Distinct().Count();
        var revenue = appointments.Where(a => a.Status == AppointmentStatus.Completed).Sum(a => a.Price);
        var lastActivity = appointments.Count > 0 ? appointments.Max(a => a.CreatedAt) : (DateTime?)null;

        return ToDto(barber, clientCount, appointments.Count, revenue, lastActivity);
    }

    public async Task ResetPasswordAsync(Guid barberId, ResetBarberPasswordRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 6)
        {
            throw new AppointmentValidationException("La nueva contraseña debe tener al menos 6 caracteres.");
        }

        var barber = await GetRequiredAsync(barberId);
        barber.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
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

    private static BarberSummaryDto ToDto(
        Domain.Entities.Barber b, int clientCount, int appointmentCount, decimal revenue, DateTime? lastActivity) => new(
        b.Id, b.BusinessName, b.Slug, b.Username, b.Email, b.Status, b.CreatedAt,
        b.IsOnTrial, b.SubscriptionDueDate, clientCount, appointmentCount, revenue, lastActivity);
}
