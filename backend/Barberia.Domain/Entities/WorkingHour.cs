namespace Barberia.Domain.Entities;

// DayOfWeek: 0 = Sunday ... 6 = Saturday (matches System.DayOfWeek)
public class WorkingHour
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public DayOfWeek DayOfWeek { get; set; }
    public bool IsActive { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public TimeSpan? BreakStart { get; set; }
    public TimeSpan? BreakEnd { get; set; }
    public decimal Price { get; set; }
}
