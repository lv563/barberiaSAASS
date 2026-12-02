using Barberia.Application.DTOs;
using Barberia.Application.Interfaces;
using Barberia.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Barberia.Api.Controllers;

[ApiController]
[Route("api/schedule")]
[Authorize(Roles = AppRoles.Barber)]
public class ScheduleController : ControllerBase
{
    private readonly IScheduleService _scheduleService;
    private readonly ICurrentBarberAccessor _currentBarber;

    public ScheduleController(IScheduleService scheduleService, ICurrentBarberAccessor currentBarber)
    {
        _scheduleService = scheduleService;
        _currentBarber = currentBarber;
    }

    [HttpGet("working-hours")]
    public async Task<IActionResult> GetWorkingHours()
    {
        return Ok(await _scheduleService.GetWorkingHoursAsync(_currentBarber.BarberId));
    }

    [HttpPut("working-hours")]
    public async Task<IActionResult> UpdateWorkingHour(UpdateWorkingHourRequest request)
    {
        try
        {
            return Ok(await _scheduleService.UpdateWorkingHourAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        return Ok(await _scheduleService.GetSettingsAsync(_currentBarber.BarberId));
    }

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings(UpdateAppointmentSettingsRequest request)
    {
        try
        {
            return Ok(await _scheduleService.UpdateSettingsAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("blocked-dates")]
    public async Task<IActionResult> GetBlockedDates()
    {
        return Ok(await _scheduleService.GetBlockedDatesAsync(_currentBarber.BarberId));
    }

    [HttpPost("blocked-dates")]
    public async Task<IActionResult> AddBlockedDate(CreateBlockedDateRequest request)
    {
        try
        {
            return Ok(await _scheduleService.AddBlockedDateAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("blocked-dates/{id:guid}")]
    public async Task<IActionResult> RemoveBlockedDate(Guid id)
    {
        await _scheduleService.RemoveBlockedDateAsync(_currentBarber.BarberId, id);
        return NoContent();
    }

    [HttpGet("blocked-slots")]
    public async Task<IActionResult> GetBlockedTimeSlots()
    {
        return Ok(await _scheduleService.GetBlockedTimeSlotsAsync(_currentBarber.BarberId));
    }

    [HttpPost("blocked-slots")]
    public async Task<IActionResult> AddBlockedTimeSlot(CreateBlockedTimeSlotRequest request)
    {
        try
        {
            return Ok(await _scheduleService.AddBlockedTimeSlotAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("blocked-slots/{id:guid}")]
    public async Task<IActionResult> RemoveBlockedTimeSlot(Guid id)
    {
        await _scheduleService.RemoveBlockedTimeSlotAsync(_currentBarber.BarberId, id);
        return NoContent();
    }

    [HttpGet("price-overrides")]
    public async Task<IActionResult> GetDatePriceOverrides()
    {
        return Ok(await _scheduleService.GetDatePriceOverridesAsync(_currentBarber.BarberId));
    }

    [HttpPost("price-overrides")]
    public async Task<IActionResult> SetDatePriceOverride(SetDatePriceOverrideRequest request)
    {
        try
        {
            return Ok(await _scheduleService.SetDatePriceOverrideAsync(_currentBarber.BarberId, request));
        }
        catch (AppointmentValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("price-overrides/{id:guid}")]
    public async Task<IActionResult> RemoveDatePriceOverride(Guid id)
    {
        await _scheduleService.RemoveDatePriceOverrideAsync(_currentBarber.BarberId, id);
        return NoContent();
    }
}
