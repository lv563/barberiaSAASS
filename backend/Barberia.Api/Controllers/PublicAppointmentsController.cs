using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Barberia.Api.Controllers;

// Public booking endpoint for a specific barber's own link (/b/{slug}): no login required.
[ApiController]
[Route("api/b/{slug}/appointments")]
[AllowAnonymous]
public class PublicAppointmentsController : ControllerBase
{
    private readonly IAppointmentService _appointmentService;
    private readonly IBarberDirectoryService _barberDirectory;

    public PublicAppointmentsController(IAppointmentService appointmentService, IBarberDirectoryService barberDirectory)
    {
        _appointmentService = appointmentService;
        _barberDirectory = barberDirectory;
    }

    [HttpPost]
    [EnableRateLimiting("booking")]
    public async Task<ActionResult<AppointmentDto>> Create(string slug, CreateAppointmentRequest request)
    {
        var barber = await _barberDirectory.ResolveApprovedBySlugAsync(slug);
        if (barber is null)
        {
            return NotFound(new { message = "Barbería no encontrada." });
        }

        try
        {
            var appointment = await _appointmentService.CreateAppointmentAsync(barber.Id, request);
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
}
