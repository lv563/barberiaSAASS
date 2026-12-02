using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Text;
using System.Text.Json;
using Barberia.Application.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Barberia.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly EmailSettings _settings;
    private readonly ILogger<EmailService> _logger;
    private readonly IHttpClientFactory _httpClientFactory;

    public EmailService(IOptions<EmailSettings> settings, ILogger<EmailService> logger, IHttpClientFactory httpClientFactory)
    {
        _settings = settings.Value;
        _logger = logger;
        _httpClientFactory = httpClientFactory;
    }

    public async Task SendNewAppointmentNotificationAsync(string customerName, string customerPhone, DateOnly date, TimeSpan startTime)
    {
        if (string.IsNullOrWhiteSpace(_settings.AdminNotificationEmail))
        {
            _logger.LogWarning("AdminNotificationEmail is not configured; skipping new-appointment email notification.");
            return;
        }

        var subject = "Nueva cita reservada";
        var body = $"""
            Se ha reservado una nueva cita.

            Cliente: {customerName}
            Teléfono: {customerPhone}
            Fecha: {date:yyyy-MM-dd}
            Hora: {startTime:hh\:mm}
            """;

        try
        {
            if (string.Equals(_settings.Provider, "Resend", StringComparison.OrdinalIgnoreCase))
            {
                await SendWithResendAsync(subject, body);
            }
            else
            {
                await SendWithSmtpAsync(subject, body);
            }
        }
        catch (Exception ex)
        {
            // A notification failure must never block the booking itself.
            _logger.LogError(ex, "Failed to send new-appointment email notification.");
        }
    }

    private async Task SendWithSmtpAsync(string subject, string body)
    {
        if (string.IsNullOrWhiteSpace(_settings.SmtpHost))
        {
            _logger.LogWarning("SMTP is not configured; skipping email notification.");
            return;
        }

        using var message = new MailMessage
        {
            From = new MailAddress(_settings.FromAddress, _settings.FromName),
            Subject = subject,
            Body = body,
            IsBodyHtml = false
        };
        message.To.Add(_settings.AdminNotificationEmail);

        using var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
        {
            EnableSsl = _settings.SmtpUseSsl,
            Credentials = new NetworkCredential(_settings.SmtpUser, _settings.SmtpPassword)
        };

        await client.SendMailAsync(message);
    }

    private async Task SendWithResendAsync(string subject, string body)
    {
        if (string.IsNullOrWhiteSpace(_settings.ResendApiKey))
        {
            _logger.LogWarning("Resend API key is not configured; skipping email notification.");
            return;
        }

        var client = _httpClientFactory.CreateClient();
        client.BaseAddress = new Uri("https://api.resend.com/");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ResendApiKey);

        var payload = new
        {
            from = $"{_settings.FromName} <{_settings.FromAddress}>",
            to = new[] { _settings.AdminNotificationEmail },
            subject,
            text = body
        };

        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        var response = await client.PostAsync("emails", content);
        response.EnsureSuccessStatusCode();
    }
}
