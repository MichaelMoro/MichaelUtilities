using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EventsApp.Infrastructure.Data;
using EventsApp.Domain.Entities;
using EventsApp.Domain.Enums;
using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParticipationsController : BaseApiController
{
    private readonly ApplicationDbContext _context;

    public ParticipationsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpPost]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> Participate([FromBody] ParticipateRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        // Verifica se l'evento esiste
        var eventExists = await _context.Events.AnyAsync(e => e.Id == request.EventId && !e.IsDeleted);
        if (!eventExists)
            return NotFound(new { message = "Event not found" });

        // Verifica se esiste già una partecipazione (anche cancellata)
        var existingParticipation = await _context.EventParticipations
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(ep => ep.EventId == request.EventId && ep.UserId == userId);


        if (existingParticipation != null)
        {
            // Ripristina o aggiorna la partecipazione esistente
            existingParticipation.IsDeleted = false;
            existingParticipation.Status = request.Status;
            existingParticipation.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            // Crea nuova partecipazione
            var participation = new EventParticipation
            {
                Id = Guid.NewGuid(),
                EventId = request.EventId,
                UserId = userId,
                Status = request.Status,
                CreatedAt = DateTime.UtcNow
            };
            _context.EventParticipations.Add(participation);
        }

        await _context.SaveChangesAsync();

        return Ok(new { message = "Participation updated successfully" });
    }

    [HttpDelete("{eventId}")]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> RemoveParticipation(Guid eventId)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var participation = await _context.EventParticipations
            .Include(ep => ep.Event)
            .FirstOrDefaultAsync(ep => ep.EventId == eventId && ep.UserId == userId && !ep.IsDeleted);

        if (participation == null)
            return NotFound();

        // Check evento concluso
        var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);
        if (participation.Event.StartDate < today)
            return BadRequest(new { message = "Non puoi rimuovere la partecipazione a un evento concluso" });


        participation.IsDeleted = true;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Participation removed successfully" });
    }

    [HttpGet("event/{eventId}")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetEventParticipations(Guid eventId)
    {
        var userId = GetCurrentUserId();

        var participations = await _context.EventParticipations
            .Where(ep => ep.EventId == eventId && !ep.IsDeleted)
            .Select(ep => new
            {
                ep.Id,
                ep.UserId,
                ep.Status,
                IsCurrentUser = ep.UserId == userId
            })
            .ToListAsync();

        return Ok(participations);
    }

    [HttpGet("user")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetUserParticipations()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var participations = await _context.EventParticipations
            .Include(ep => ep.Event)
            .ThenInclude(e => e.Venue)
            .Where(ep => ep.UserId == userId && !ep.IsDeleted)
            .Select(ep => new
            {
                ep.Id,
                ep.EventId,
                ep.Status,
                Event = new
                {
                    ep.Event.Id,
                    ep.Event.Title,
                    ep.Event.Description,
                    ep.Event.StartDate,
                    ep.Event.EndDate,
                    ep.Event.ImageUrl,
                    ep.Event.Price,
                    Venue = new
                    {
                        ep.Event.Venue.Id,
                        ep.Event.Venue.Name,
                        ep.Event.Venue.City
                    }
                }
            })
            .ToListAsync();

        return Ok(participations);
    }
}

public class ParticipateRequest
{
    [Required(ErrorMessage = "EventId is required")]
    public Guid EventId { get; set; }

    [Required(ErrorMessage = "Status is required")]
    [EnumDataType(typeof(ParticipationStatus), ErrorMessage = "Invalid participation status")]
    public ParticipationStatus Status { get; set; }
}