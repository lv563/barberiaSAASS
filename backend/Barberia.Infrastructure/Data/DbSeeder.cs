using Barberia.Domain.Entities;
using Barberia.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Data;

public static class DbSeeder
{
    private static readonly Guid LegacyBarberId = Guid.Empty;

    public static async Task SeedAsync(BarberiaDbContext db, string adminUsername, string adminPassword)
    {
        await db.Database.MigrateAsync();

        if (!await db.AdminUsers.AnyAsync())
        {
            db.AdminUsers.Add(new AdminUser
            {
                Username = adminUsername,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword)
            });
            await db.SaveChangesAsync();
        }

        // Data created before multi-tenancy existed has no owning barber yet (BarberId defaults to
        // Guid.Empty). Assign it all to one "default" barber so it isn't orphaned, instead of lost.
        var hasLegacyRows = await db.WorkingHours.AnyAsync(w => w.BarberId == LegacyBarberId)
            || await db.Appointments.AnyAsync(a => a.BarberId == LegacyBarberId)
            || await db.AppointmentSettings.AnyAsync(s => s.BarberId == LegacyBarberId)
            || await db.BlockedDates.AnyAsync(b => b.BarberId == LegacyBarberId)
            || await db.BlockedTimeSlots.AnyAsync(b => b.BarberId == LegacyBarberId);

        if (hasLegacyRows)
        {
            var defaultBarber = await db.Barbers.FirstOrDefaultAsync(b => b.Slug == "default");
            if (defaultBarber is null)
            {
                defaultBarber = new Barber
                {
                    BusinessName = "Barbería",
                    Slug = "default",
                    Username = adminUsername,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword),
                    Status = BarberStatus.Approved
                };
                db.Barbers.Add(defaultBarber);
                await db.SaveChangesAsync();
            }

            var newId = defaultBarber.Id;
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE \"WorkingHours\" SET \"BarberId\" = {newId} WHERE \"BarberId\" = {LegacyBarberId}");
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE \"Appointments\" SET \"BarberId\" = {newId} WHERE \"BarberId\" = {LegacyBarberId}");
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE \"AppointmentSettings\" SET \"BarberId\" = {newId} WHERE \"BarberId\" = {LegacyBarberId}");
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE \"BlockedDates\" SET \"BarberId\" = {newId} WHERE \"BarberId\" = {LegacyBarberId}");
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE \"BlockedTimeSlots\" SET \"BarberId\" = {newId} WHERE \"BarberId\" = {LegacyBarberId}");
        }

        await db.SaveChangesAsync();
    }
}
