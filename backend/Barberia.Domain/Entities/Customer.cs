namespace Barberia.Domain.Entities;

// A barber's own client record, kept separate from Appointment so the barber can annotate
// payment/trial status even for a client with no appointments yet.
public class Customer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public bool IsTrial { get; set; }
    public DateOnly? LastPaymentDate { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
