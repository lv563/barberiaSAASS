using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

// Super admin login (the app owner's own account, seeded via AdminSeed).
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        var result = await _authService.LoginAsync(request);
        if (result is null)
        {
            return Unauthorized(new { message = "Usuario o contraseña incorrectos." });
        }

        return Ok(result);
    }
}
