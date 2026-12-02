namespace Barberia.Infrastructure.Services;

public class EmailSettings
{
    public string Provider { get; set; } = "Smtp"; // "Smtp" or "Resend"
    public string FromAddress { get; set; } = "no-reply@barberia.local";
    public string FromName { get; set; } = "Barberia";
    public string AdminNotificationEmail { get; set; } = string.Empty;

    // SMTP
    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public string SmtpUser { get; set; } = string.Empty;
    public string SmtpPassword { get; set; } = string.Empty;
    public bool SmtpUseSsl { get; set; } = true;

    // Resend
    public string ResendApiKey { get; set; } = string.Empty;
}
