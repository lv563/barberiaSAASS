namespace Barberia.Domain.Entities;

// Full day off: holidays, vacations, specific days the barber does not work.
public class BlockedDate
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public DateOnly Date { get; set; }
    public string? Reason { get; set; }
}
