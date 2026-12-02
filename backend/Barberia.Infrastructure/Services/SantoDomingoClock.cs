using Barberia.Application.Interfaces;

namespace Barberia.Infrastructure.Services;

public class SantoDomingoClock : IClock
{
    private static readonly TimeZoneInfo Tz = ResolveTimeZone();

    private static TimeZoneInfo ResolveTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("America/Santo_Domingo"); }
        catch (TimeZoneNotFoundException)
        {
            // Fallback for Windows ICU id variants.
            return TimeZoneInfo.FindSystemTimeZoneById("SA Western Standard Time");
        }
    }

    public DateTime Now => TimeZoneInfo.ConvertTime(DateTime.UtcNow, Tz);
    public DateOnly Today => DateOnly.FromDateTime(Now);
}
