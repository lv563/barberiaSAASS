using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Domain.Entities;
using Barberia.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Barberia.Infrastructure.Services;

public class CustomerService : ICustomerService
{
    private readonly BarberiaDbContext _db;

    public CustomerService(BarberiaDbContext db)
    {
        _db = db;
    }

    public async Task<List<ClientDto>> GetClientsAsync(Guid barberId)
    {
        var appointments = await _db.Appointments
            .Where(a => a.BarberId == barberId)
            .ToListAsync();

        var customers = await _db.Customers
            .Where(c => c.BarberId == barberId)
            .ToListAsync();

        var byPhone = appointments
            .GroupBy(a => a.CustomerPhone)
            .Select(g => new
            {
                Phone = g.Key,
                Name = g.OrderByDescending(a => a.CreatedAt).First().CustomerName,
                Count = g.Count(),
                LastDate = g.Max(a => a.Date)
            })
            .ToDictionary(x => x.Phone, x => x);

        var phones = new HashSet<string>(byPhone.Keys);
        phones.UnionWith(customers.Select(c => c.Phone));

        var result = new List<ClientDto>();
        foreach (var phone in phones)
        {
            byPhone.TryGetValue(phone, out var appt);
            var customer = customers.FirstOrDefault(c => c.Phone == phone);

            result.Add(new ClientDto(
                customer?.Id,
                customer?.Name ?? appt?.Name ?? phone,
                phone,
                customer?.IsTrial ?? false,
                customer?.LastPaymentDate,
                customer?.Notes,
                appt?.Count ?? 0,
                appt?.LastDate));
        }

        return result.OrderByDescending(c => c.LastAppointmentDate).ThenBy(c => c.Name).ToList();
    }

    public async Task<List<AppointmentDto>> GetClientAppointmentsAsync(Guid barberId, string phone)
    {
        var appointments = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.CustomerPhone == phone)
            .OrderByDescending(a => a.Date)
            .ThenByDescending(a => a.StartTime)
            .ToListAsync();

        return appointments.Select(ToDto).ToList();
    }

    public async Task<ClientDto> UpsertClientAsync(Guid barberId, UpdateClientRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Phone))
        {
            throw new AppointmentValidationException("El teléfono del cliente es obligatorio.");
        }

        var phone = request.Phone.Trim();
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.BarberId == barberId && c.Phone == phone);

        if (customer is null)
        {
            customer = new Customer { BarberId = barberId, Phone = phone };
            _db.Customers.Add(customer);
        }

        customer.Name = string.IsNullOrWhiteSpace(request.Name) ? phone : request.Name.Trim();
        customer.IsTrial = request.IsTrial;
        customer.LastPaymentDate = request.LastPaymentDate;
        customer.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();

        await _db.SaveChangesAsync();

        var stats = await _db.Appointments
            .Where(a => a.BarberId == barberId && a.CustomerPhone == phone)
            .GroupBy(a => a.CustomerPhone)
            .Select(g => new { Count = g.Count(), LastDate = g.Max(a => a.Date) })
            .FirstOrDefaultAsync();

        return new ClientDto(
            customer.Id,
            customer.Name,
            customer.Phone,
            customer.IsTrial,
            customer.LastPaymentDate,
            customer.Notes,
            stats?.Count ?? 0,
            stats?.LastDate);
    }

    private static AppointmentDto ToDto(Appointment a) => new(
        a.Id,
        a.CustomerName,
        a.CustomerPhone,
        a.Date,
        a.StartTime.ToString(@"hh\:mm"),
        a.EndTime.ToString(@"hh\:mm"),
        a.Status,
        a.Price,
        a.CreatedAt);
}
