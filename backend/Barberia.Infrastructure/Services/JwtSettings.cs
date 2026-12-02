namespace Barberia.Infrastructure.Services;

public class JwtSettings
{
    public string Secret { get; set; } = string.Empty;
    public string Issuer { get; set; } = "BarberiaApi";
    public string Audience { get; set; } = "BarberiaClient";
    public int ExpirationMinutes { get; set; } = 480;
}
