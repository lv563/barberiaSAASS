namespace Barberia.Domain.Entities;

// One settings row per barber (tenant).
public class AppointmentSettings
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid BarberId { get; set; }
    public int SlotDurationMinutes { get; set; } = 30;
}
