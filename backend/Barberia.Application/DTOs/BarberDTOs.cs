using Barberia.Domain.Enums;

namespace Barberia.Application.DTOs;

public record RegisterBarberRequest(string BusinessName, string Username, string Password, string? Email);
public record RegisterBarberResponse(string Message);

public record BarberLoginRequest(string Username, string Password);
public record BarberLoginResponse(string Token, string Username, string BusinessName, string Slug, DateTime ExpiresAt);

public record BarberSummaryDto(
    Guid Id,
    string BusinessName,
    string Slug,
    string Username,
    string? Email,
    BarberStatus Status,
    DateTime CreatedAt);
