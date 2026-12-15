using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

// Barber (tenant) self-registration and login.
[ApiController]
[Route("api/barber-auth")]
[AllowAnonymous]
public class BarberAuthController : ControllerBase
{
    private readonly IBarberAuthService _barberAuthService;

    public BarberAuthController(IBarberAuthService barberAuthService)
    {
        _barberAuthService = barberAuthService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<RegisterBarberResponse>> Register(RegisterBarberRequest request)
    {
        try
        {
            var result = await _barberAuthService.RegisterAsync(request);
            return Ok(result);
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("available-users")]
    public async Task<ActionResult<List<AvailableBarberUserDto>>> AvailableUsers()
    {
        var result = await _barberAuthService.GetAvailableUsersAsync();
        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<ActionResult<BarberLoginResponse>> Login(BarberLoginRequest request)
    {
        try
        {
            var result = await _barberAuthService.LoginAsync(request);
            if (result is null)
            {
                return Unauthorized(new { message = "Usuario o contraseña incorrectos." });
            }

            return Ok(result);
        }
        catch (AppointmentValidationException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }
}
