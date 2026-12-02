using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Data;
using Barberia.Infrastructure.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Barberia.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<BarberiaDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("DefaultConnection")));

        services.Configure<JwtSettings>(configuration.GetSection("Jwt"));
        services.Configure<EmailSettings>(configuration.GetSection("Email"));

        services.AddHttpClient();
        services.AddSingleton<IHttpContextAccessor, HttpContextAccessor>();

        services.AddScoped<JwtTokenFactory>();
        services.AddScoped<IClock, SantoDomingoClock>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IBarberAuthService, BarberAuthService>();
        services.AddScoped<ISuperAdminService, SuperAdminService>();
        services.AddScoped<IBarberDirectoryService, BarberDirectoryService>();
        services.AddScoped<ICurrentBarberAccessor, CurrentBarberAccessor>();
        services.AddScoped<IAvailabilityService, AvailabilityService>();
        services.AddScoped<IAppointmentService, AppointmentService>();
        services.AddScoped<IScheduleService, ScheduleService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IEmailService, EmailService>();

        return services;
    }
}
