using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public abstract class BaseApiController : ControllerBase
{
    protected Guid GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.TryParse(userIdClaim, out var userId) ? userId : Guid.Empty;
    }

    protected string? GetCurrentUserEmail()
    {
        return User.FindFirst(ClaimTypes.Email)?.Value;
    }

    protected bool IsCurrentUserInRole(string role)
    {
        return User.IsInRole(role);
    }

    protected bool IsAdminOrOwner(Guid ownerId)
    {
        return IsCurrentUserInRole("Admin") || GetCurrentUserId() == ownerId;
    }

    protected IActionResult UnauthorizedWithMessage(string message = "Unauthorized")
    {
        return Unauthorized(new { message });
    }

    protected IActionResult ForbiddenWithMessage(string message = "Forbidden")
    {
        return StatusCode(403, new { message });
    }

    protected IActionResult NotFoundWithMessage(string message = "Resource not found")
    {
        return NotFound(new { message });
    }

    protected IActionResult BadRequestWithMessage(string message)
    {
        return BadRequest(new { message });
    }

    protected IActionResult OkWithMessage(string message)
    {
        return Ok(new { message });
    }

    protected IActionResult CreatedWithId(Guid id, string message = "Created successfully")
    {
        return Ok(new { id, message });
    }
}
