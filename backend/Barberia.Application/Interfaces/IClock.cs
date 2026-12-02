namespace Barberia.Application.Interfaces;

// Provides the current date/time in America/Santo_Domingo, the barbershop's only operating timezone.
public interface IClock
{
    DateTime Now { get; }
    DateOnly Today { get; }
}
