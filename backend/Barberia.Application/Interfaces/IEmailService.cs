namespace Barberia.Application.Interfaces;

public interface IEmailService
{
    Task SendNewAppointmentNotificationAsync(string customerName, string customerPhone, DateOnly date, TimeSpan startTime);
}
