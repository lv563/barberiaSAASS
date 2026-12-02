using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Domain.Enums;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class SuperAdminService : ISuperAdminService
{
    private const int RecentActivityDays = 14;

    private readonly BarberiaDbContext _db;

    public SuperAdminService(BarberiaDbContext db)
    {
        _db = db;
    }

    public async Task<List<BarberSummaryDto>> GetBarbersAsync()
    {
        var barbers = await _db.Barbers.OrderByDescending(b => b.CreatedAt).ToListAsync();
        var appointments = await _db.Appointments.ToListAsync();
        var byBarber = appointments.GroupBy(a => a.BarberId).ToDictionary(g => g.Key, g => g.ToList());
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        return barbers.Select(b => ToDto(b, byBarber.GetValueOrDefault(b.Id, new List<Appointment>()), today)).ToList();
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
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        return ToDto(barber, appointments, today);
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

    private async Task<Barber> GetRequiredAsync(Guid barberId)
    {
        var barber = await _db.Barbers.FirstOrDefaultAsync(b => b.Id == barberId);
        if (barber is null)
        {
            throw new AppointmentValidationException("El barbero no existe.");
        }
        return barber;
    }

    private static BarberSummaryDto ToDto(Barber b, List<Appointment> appointments, DateOnly today)
    {
        var clientCount = appointments.Select(a => a.CustomerPhone).Distinct().Count();
        var revenue = appointments.Where(a => a.Status == AppointmentStatus.Completed).Sum(a => a.Price);
        var lastActivity = appointments.Count > 0 ? appointments.Max(a => a.CreatedAt) : (DateTime?)null;

        var recentActivity = new List<DailyCountDto>();
        for (var i = RecentActivityDays - 1; i >= 0; i--)
        {
            var day = today.AddDays(-i);
            var count = appointments.Count(a => a.Date == day);
            recentActivity.Add(new DailyCountDto(day, count));
        }

        double avgPerDay = 0, avgPerWeek = 0, avgPerMonth = 0;
        if (appointments.Count > 0)
        {
            var firstDate = appointments.Min(a => a.Date);
            var daysSpan = Math.Max(1, today.DayNumber - firstDate.DayNumber + 1);
            avgPerDay = (double)appointments.Count / daysSpan;
            avgPerWeek = avgPerDay * 7;
            avgPerMonth = avgPerDay * 30.44;
        }

        return new BarberSummaryDto(
            b.Id, b.BusinessName, b.Slug, b.Username, b.Email, b.Status, b.CreatedAt,
            b.IsOnTrial, b.SubscriptionDueDate, clientCount, appointments.Count, revenue, lastActivity,
            recentActivity, avgPerDay, avgPerWeek, avgPerMonth);
    }
}
