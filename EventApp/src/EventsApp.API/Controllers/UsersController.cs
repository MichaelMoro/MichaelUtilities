using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EventsApp.Infrastructure.Data;
using System.Security.Claims;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public UsersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetPublicProfile(Guid id)
    {
        var user = await _context.Users
            .Where(u => u.Id == id && !u.IsDeleted)
            .Select(u => new
            {
                u.Id,
                u.FirstName,
                u.LastName,
                u.City,
                u.ProfileImageUrl,
                Roles = _context.UserRoles
                    .Where(ur => ur.UserId == u.Id)
                    .Join(_context.Roles,
                        ur => ur.RoleId,
                        r => r.Id,
                        (ur, r) => r.Name)
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (user == null)
            return NotFound(new { message = "User not found" });

        return Ok(user);
    }

    [HttpGet("{id}/participations")]
    public async Task<IActionResult> GetUserParticipations(Guid id)
    {
        var userExists = await _context.Users.AnyAsync(u => u.Id == id && !u.IsDeleted);
        if (!userExists)
            return NotFound(new { message = "User not found" });

        var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);

        var participations = await _context.EventParticipations
            .Where(ep => ep.UserId == id && !ep.IsDeleted && !ep.Event.IsDeleted)
            .Select(ep => new
            {
                ep.Status,
                Event = new
                {
                    ep.Event.Id,
                    ep.Event.Title,
                    ep.Event.StartDate,
                    ep.Event.ImageUrl,
                    ep.Event.Price,
                    IsFuture = ep.Event.StartDate >= today,
                    Venue = new
                    {
                        ep.Event.Venue.Name,
                        ep.Event.Venue.City
                    }
                }
            })
            .ToListAsync();

        return Ok(new
        {
            Going = participations
                .Where(p => p.Status == Domain.Enums.ParticipationStatus.Going && p.Event.IsFuture)
                .Select(p => p.Event)
                .OrderBy(e => e.StartDate),
            Interested = participations
                .Where(p => p.Status == Domain.Enums.ParticipationStatus.Interested && p.Event.IsFuture)
                .Select(p => p.Event)
                .OrderBy(e => e.StartDate)
        });
    }
}