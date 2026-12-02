using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

// Authenticated barber's own appointments (the booking itself is public — see PublicAppointmentsController).
[ApiController]
[Route("api/appointments")]
[Authorize(Roles = AppRoles.Barber)]
public class AppointmentsController : ControllerBase
{
    private readonly IAppointmentService _appointmentService;
    private readonly ICurrentBarberAccessor _currentBarber;

    public AppointmentsController(IAppointmentService appointmentService, ICurrentBarberAccessor currentBarber)
    {
        _appointmentService = appointmentService;
        _currentBarber = currentBarber;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? customerName, [FromQuery] DateOnly? date)
    {
        var appointments = await _appointmentService.GetAppointmentsAsync(_currentBarber.BarberId, customerName, date);
        return Ok(appointments);
    }

    // Lets the barber jot down a walk-in or phone-in client directly from the admin panel.
    // enforceBookingWindow: false — unlike public clients, the barber can manually log any day.
    [HttpPost]
    public async Task<IActionResult> Create(CreateAppointmentRequest request)
    {
        try
        {
            var appointment = await _appointmentService.CreateAppointmentAsync(_currentBarber.BarberId, request, enforceBookingWindow: false);
            return Ok(appointment);
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (AppointmentConflictException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet("upcoming")]
    public async Task<IActionResult> GetUpcoming()
    {
        var appointments = await _appointmentService.GetUpcomingAppointmentsAsync(_currentBarber.BarberId);
        return Ok(appointments);
    }

    // Pending appointments whose date has already passed — the barber couldn't get to them that week.
    [HttpGet("overdue")]
    public async Task<IActionResult> GetOverdue()
    {
        var appointments = await _appointmentService.GetOverdueAppointmentsAsync(_currentBarber.BarberId);
        return Ok(appointments);
    }

    [HttpPost("{id:guid}/reschedule")]
    public async Task<IActionResult> Reschedule(Guid id, RescheduleAppointmentRequest request)
    {
        try
        {
            var appointment = await _appointmentService.RescheduleAppointmentAsync(_currentBarber.BarberId, id, request);
            return Ok(appointment);
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (AppointmentConflictException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var stats = await _appointmentService.GetStatsAsync(_currentBarber.BarberId);
        return Ok(stats);
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        try
        {
            await _appointmentService.CancelAppointmentAsync(_currentBarber.BarberId, id);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/complete")]
    public async Task<IActionResult> Complete(Guid id)
    {
        try
        {
            await _appointmentService.CompleteAppointmentAsync(_currentBarber.BarberId, id);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
