using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

// Public: anyone with a barber's link can check availability, no login required.
[ApiController]
[Route("api/b/{slug}/availability")]
[AllowAnonymous]
public class AvailabilityController : ControllerBase
{
    private readonly IAvailabilityService _availabilityService;
    private readonly IBarberDirectoryService _barberDirectory;

    public AvailabilityController(IAvailabilityService availabilityService, IBarberDirectoryService barberDirectory)
    {
        _availabilityService = availabilityService;
        _barberDirectory = barberDirectory;
    }

    // GET /api/b/{slug}/availability/day?date=2026-01-20
    [HttpGet("day")]
    public async Task<IActionResult> GetDay(string slug, [FromQuery] DateOnly date)
    {
        var barber = await _barberDirectory.ResolveApprovedBySlugAsync(slug);
        if (barber is null)
        {
            return NotFound(new { message = "Barbería no encontrada." });
        }

        var result = await _availabilityService.GetAvailabilityForDateAsync(barber.Id, date);
        return Ok(result);
    }

    // GET /api/b/{slug}/availability/month?year=2026&month=1
    [HttpGet("month")]
    public async Task<IActionResult> GetMonth(string slug, [FromQuery] int year, [FromQuery] int month)
    {
        if (month is < 1 or > 12)
        {
            return BadRequest(new { message = "Mes inválido." });
        }

        var barber = await _barberDirectory.ResolveApprovedBySlugAsync(slug);
        if (barber is null)
        {
            return NotFound(new { message = "Barbería no encontrada." });
        }

        var result = await _availabilityService.GetAvailabilityForMonthAsync(barber.Id, year, month);
        return Ok(result);
    }
}
