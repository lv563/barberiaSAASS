using Barberia.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Data;

public class BarberiaDbContext : DbContext
{
    public BarberiaDbContext(DbContextOptions<BarberiaDbContext> options) : base(options) { }

    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<Barber> Barbers => Set<Barber>();
    public DbSet<WorkingHour> WorkingHours => Set<WorkingHour>();
    public DbSet<BlockedDate> BlockedDates => Set<BlockedDate>();
    public DbSet<BlockedTimeSlot> BlockedTimeSlots => Set<BlockedTimeSlot>();
    public DbSet<AppointmentSettings> AppointmentSettings => Set<AppointmentSettings>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<DatePriceOverride> DatePriceOverrides => Set<DatePriceOverride>();
    public DbSet<Customer> Customers => Set<Customer>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AdminUser>(e =>
        {
            e.HasIndex(x => x.Username).IsUnique();
            e.Property(x => x.Username).HasMaxLength(100).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<Barber>(e =>
        {
            e.HasIndex(x => x.Username).IsUnique();
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.BusinessName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(80).IsRequired();
            e.Property(x => x.Username).HasMaxLength(100).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<WorkingHour>(e =>
        {
            e.HasIndex(x => new { x.BarberId, x.DayOfWeek }).IsUnique();
            e.Property(x => x.Price).HasColumnType("numeric(10,2)");
        });

        modelBuilder.Entity<BlockedDate>(e =>
        {
            e.HasIndex(x => new { x.BarberId, x.Date }).IsUnique();
        });

        modelBuilder.Entity<BlockedTimeSlot>(e =>
        {
            e.HasIndex(x => new { x.BarberId, x.Date, x.StartTime });
        });

        modelBuilder.Entity<AppointmentSettings>(e =>
        {
            e.HasIndex(x => x.BarberId).IsUnique();
        });

        modelBuilder.Entity<DatePriceOverride>(e =>
        {
            e.HasIndex(x => new { x.BarberId, x.Date }).IsUnique();
            e.Property(x => x.Price).HasColumnType("numeric(10,2)");
        });

        modelBuilder.Entity<Appointment>(e =>
        {
            e.Property(x => x.CustomerName).HasMaxLength(200).IsRequired();
            e.Property(x => x.CustomerPhone).HasMaxLength(30).IsRequired().HasDefaultValue("");
            e.Property(x => x.Price).HasColumnType("numeric(10,2)");
            // Prevents two active (pending/completed) appointments overlapping the same start slot, per barber.
            e.HasIndex(x => new { x.BarberId, x.Date, x.StartTime })
                .IsUnique()
                .HasFilter("\"Status\" <> 2");
        });

        modelBuilder.Entity<Customer>(e =>
        {
            e.HasIndex(x => new { x.BarberId, x.Phone }).IsUnique();
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            e.Property(x => x.Notes).HasMaxLength(1000);
        });
    }
}
