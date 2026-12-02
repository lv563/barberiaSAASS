namespace Barberia.Domain.Entities;

// A specific time range blocked on a specific date (e.g. a personal errand),
// without blocking the whole day.
public class BlockedTimeSlot
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public DateOnly Date { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string? Reason { get; set; }
}
