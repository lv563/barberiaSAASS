using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Barberia.Infrastructure.Data;

// Used only by `dotnet ef` design-time tooling (migrations), independent of the app's runtime startup.
public class BarberiaDbContextFactory : IDesignTimeDbContextFactory<BarberiaDbContext>
{
    public BarberiaDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("DESIGN_TIME_CONNECTION_STRING")
            ?? "Host=localhost;Port=5432;Database=barberia;Username=postgres;Password=postgres";

        var optionsBuilder = new DbContextOptionsBuilder<BarberiaDbContext>();
        optionsBuilder.UseNpgsql(connectionString);

        return new BarberiaDbContext(optionsBuilder.Options);
    }
}
