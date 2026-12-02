using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

[ApiController]
[Route("api/b/{slug}")]
[AllowAnonymous]
public class PublicBarberController : ControllerBase
{
    private readonly IBarberDirectoryService _barberDirectory;

    public PublicBarberController(IBarberDirectoryService barberDirectory)
    {
        _barberDirectory = barberDirectory;
    }

    [HttpGet]
    public async Task<IActionResult> Get(string slug)
    {
        var barber = await _barberDirectory.ResolveApprovedBySlugAsync(slug);
        if (barber is null)
        {
            return NotFound(new { message = "Barbería no encontrada." });
        }

        return Ok(new { barber.BusinessName, barber.Slug });
    }
}
