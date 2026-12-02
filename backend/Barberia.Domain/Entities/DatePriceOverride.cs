namespace Barberia.Domain.Entities;

// Overrides the weekday's default price for one specific date (e.g. a holiday surcharge).
public class DatePriceOverride
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public DateOnly Date { get; set; }
    public decimal Price { get; set; }
}
