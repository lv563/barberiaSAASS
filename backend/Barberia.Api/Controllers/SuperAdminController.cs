using Barberia.Application.DTOs;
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

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview()
    {
        return Ok(await _superAdminService.GetOverviewAsync());
    }

    [HttpGet("barbers")]
    public async Task<IActionResult> GetBarbers()
    {
        return Ok(await _superAdminService.GetBarbersAsync());
    }

    [HttpPut("barbers/{id:guid}/subscription")]
    public async Task<IActionResult> UpdateSubscription(Guid id, UpdateSubscriptionRequest request)
    {
        try
        {
            return Ok(await _superAdminService.UpdateSubscriptionAsync(id, request));
        }
        catch (AppointmentValidationException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("barbers/{id:guid}/reset-password")]
    public async Task<IActionResult> ResetPassword(Guid id, ResetBarberPasswordRequest request)
    {
        try
        {
            await _superAdminService.ResetPasswordAsync(id, request);
            return NoContent();
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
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
