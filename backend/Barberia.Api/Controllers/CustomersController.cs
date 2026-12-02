using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

// Lets a barber see their own client list, each client's history, and annotate payment/trial status.
[ApiController]
[Route("api/customers")]
[Authorize(Roles = AppRoles.Barber)]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _customerService;
    private readonly ICurrentBarberAccessor _currentBarber;

    public CustomersController(ICustomerService customerService, ICurrentBarberAccessor currentBarber)
    {
        _customerService = customerService;
        _currentBarber = currentBarber;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _customerService.GetClientsAsync(_currentBarber.BarberId));
    }

    [HttpGet("{phone}/appointments")]
    public async Task<IActionResult> GetAppointments(string phone)
    {
        return Ok(await _customerService.GetClientAppointmentsAsync(_currentBarber.BarberId, phone));
    }

    [HttpPut]
    public async Task<IActionResult> Upsert(UpdateClientRequest request)
    {
        try
        {
            return Ok(await _customerService.UpsertClientAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
