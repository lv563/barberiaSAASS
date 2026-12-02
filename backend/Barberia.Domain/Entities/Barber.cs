using Barberia.Domain.Enums;

namespace Barberia.Domain.Entities;

// A tenant: one independent barbershop with its own schedule, settings and appointments.
public class Barber
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string BusinessName { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string? Email { get; set; }
    public BarberStatus Status { get; set; } = BarberStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Platform subscription bookkeeping, managed by the super admin.
    public bool IsOnTrial { get; set; } = true;
    public DateOnly? SubscriptionDueDate { get; set; }
}
