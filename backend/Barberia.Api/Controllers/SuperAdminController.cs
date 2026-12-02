using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

[ApiController]
[Route("api/super-admin")]
[Authorize(Roles = AppRoles.SuperAdmin)]
public class SuperAdminController : ControllerBase
{
    private readonly ISuperAdminService _superAdminService;

    public SuperAdminController(ISuperAdminService superAdminService)
    {
        _superAdminService = superAdminService;
    }

    [HttpGet("barbers")]
    public async Task<IActionResult> GetBarbers()
    {
        return Ok(await _superAdminService.GetBarbersAsync());
    }

    [HttpPost("barbers/{id:guid}/approve")]
    public async Task<IActionResult> Approve(Guid id)
    {
        try
        {
            await _superAdminService.ApproveBarberAsync(id);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("barbers/{id:guid}/disable")]
    public async Task<IActionResult> Disable(Guid id)
    {
        try
        {
            await _superAdminService.DisableBarberAsync(id);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("barbers/{id:guid}/enable")]
    public async Task<IActionResult> Enable(Guid id)
    {
        try
        {
            await _superAdminService.EnableBarberAsync(id);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
