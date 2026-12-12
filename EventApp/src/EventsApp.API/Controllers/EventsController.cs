using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EventsApp.Infrastructure.Data;
using EventsApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly SanitizerService _sanitizer;

    public EventsController(ApplicationDbContext context, SanitizerService sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;

    }

    [HttpGet]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetEvents(
     [FromQuery] string? search,
     [FromQuery] string? city,
     [FromQuery] string? category,
     [FromQuery] DateTime? startDate,
     [FromQuery] DateTime? endDate)
    {
        var query = _context.Events
            .Include(e => e.Venue)
            .Where(e => !e.IsDeleted && e.Status == Domain.Enums.EventStatus.Published)
            .AsQueryable();

        // Solo eventi futuri di default (a meno che non sia richiesto esplicitamente il passato)
        var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);
        query = query.Where(e =>
            e.StartDate >= today ||
            (e.EndDate.HasValue && e.EndDate.Value >= today)
        );

        // Filtro per ricerca testuale
        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(e =>
                e.Title.ToLower().Contains(search.ToLower()) ||
                e.Description.ToLower().Contains(search.ToLower()) ||
                e.Venue.Name.ToLower().Contains(search.ToLower()));
        }

        // Filtro per città
        if (!string.IsNullOrWhiteSpace(city))
        {
            query = query.Where(e => e.Venue.City.ToLower() == city.ToLower());
        }

        // Filtro per categoria
        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(e => e.Category == category);
        }

        // Filtro per data inizio
        if (startDate.HasValue)
        {
            var searchDate = DateTime.SpecifyKind(startDate.Value.Date, DateTimeKind.Utc);

            query = query.Where(e =>
                searchDate >= e.StartDate.Date &&
                (e.EndDate.HasValue
                    ? searchDate <= e.EndDate.Value.Date
                    : e.StartDate.Date == searchDate)
            );
        }

        if (search != null && search.Length > 200)
            return BadRequest(new { message = "Search term cannot exceed 200 characters" });

        if (startDate.HasValue && endDate.HasValue && endDate.Value < startDate.Value)
            return BadRequest(new { message = "End date cannot be before start date" });

        var events = await query
            .OrderBy(e => e.StartDate)
            .Select(e => new
            {
                e.Id,
                e.Title,
                e.Description,
                e.StartDate,
                e.EndDate,
                e.Status,
                e.ImageUrl,
                e.MaxParticipants,
                e.Price,
                e.Category,
                e.VenueId,
                Venue = new
                {
                    e.Venue.Id,
                    e.Venue.Name,
                    e.Venue.Description,
                    e.Venue.Address,
                    e.Venue.City,
                    e.Venue.Latitude,
                    e.Venue.Longitude,
                    e.Venue.PhoneNumber,
                    e.Venue.Website,
                    e.Venue.LogoUrl
                },
                e.CreatedByUserId
            })
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("{id}")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetEvent(Guid id)
    {
        var evt = await _context.Events
            .Include(e => e.Venue)
            .Where(e => e.Id == id && !e.IsDeleted)
            .Select(e => new
            {
                e.Id,
                e.Title,
                e.Description,
                e.StartDate,
                e.EndDate,
                e.Status,
                e.ImageUrl,
                e.MaxParticipants,
                e.Price,
                e.Category,
                e.VenueId,
                Venue = new
                {
                    e.Venue.Id,
                    e.Venue.Name,
                    e.Venue.Description,
                    e.Venue.Address,
                    e.Venue.City,
                    e.Venue.Latitude,
                    e.Venue.Longitude,
                    e.Venue.PhoneNumber,
                    e.Venue.Website,
                    e.Venue.LogoUrl
                },
                e.CreatedByUserId
            })
            .FirstOrDefaultAsync();

        if (evt == null)
            return NotFound();

        return Ok(evt);
    }


    [HttpPost]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> CreateEvent([FromBody] CreateEventRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        // Solo i Local possono creare eventi
        if (!User.IsInRole("Local") && !User.IsInRole("Admin"))
            return Forbid();

        // Verifica che il locale appartenga all'utente
        var venue = await _context.Venues.FirstOrDefaultAsync(v => v.Id == request.VenueId && !v.IsDeleted);

        if (venue == null)
            return NotFound(new { message = "Venue not found" });

        if (venue.OwnerId != userId && !User.IsInRole("Admin"))
            return Forbid("You can only create events in your own venue");

        if (request.EndDate.HasValue && request.EndDate.Value <= request.StartDate)
            return BadRequest(new { message = "End date must be after start date" });

        var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);
        if (request.StartDate.Date < today)
            return BadRequest(new { message = "La data di inizio deve essere futura" });

        // Sanitizza campi testo libero
        request.Title = _sanitizer.SanitizeRequired(request.Title);
        request.Description = _sanitizer.SanitizeRequired(request.Description);
        request.Category = _sanitizer.Sanitize(request.Category);

        var newEvent = new Domain.Entities.Event
        {
            Id = Guid.NewGuid(),
            Title = request.Title,
            Description = request.Description,
            StartDate = request.StartDate.ToUniversalTime(),
            EndDate = request.EndDate?.ToUniversalTime(),
            Status = Enum.Parse<Domain.Enums.EventStatus>(request.Status),
            ImageUrl = request.ImageUrl,
            MaxParticipants = request.MaxParticipants,
            Price = request.Price,
            Category = request.Category,
            VenueId = request.VenueId,
            CreatedByUserId = userId,
            CreatedAt = DateTime.UtcNow,
            IsDeleted = false
        };

        _context.Events.Add(newEvent);
        await _context.SaveChangesAsync();

        return Ok(new { id = newEvent.Id, message = "Event created successfully" });
    }

    [HttpPut("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> UpdateEvent(Guid id, [FromBody] UpdateEventRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        if (!User.IsInRole("Local") && !User.IsInRole("Admin"))
            return Forbid();

        var evt = await _context.Events.FirstOrDefaultAsync(e => e.Id == id && !e.IsDeleted);
        if (evt == null)
            return NotFound();

        // Verifica che l'utente sia il creatore
        if (evt.CreatedByUserId != userId)
            return Forbid();

        // Se cambia venue, verifica che il nuovo venue sia suo
        if (request.VenueId != evt.VenueId)
        {
            var newVenue = await _context.Venues.FirstOrDefaultAsync(v => v.Id == request.VenueId && !v.IsDeleted);

            if (newVenue == null)
                return NotFound(new { message = "Venue not found" });

            if (newVenue.OwnerId != userId && !User.IsInRole("Admin"))
                return Forbid("You can only assign events to your own venue");
        }

        if (request.EndDate.HasValue && request.EndDate.Value <= request.StartDate)
            return BadRequest(new { message = "End date must be after start date" });

        // Sanitizza campi testo libero
        request.Title = _sanitizer.SanitizeRequired(request.Title);
        request.Description = _sanitizer.SanitizeRequired(request.Description);
        request.Category = _sanitizer.Sanitize(request.Category);

        evt.Title = request.Title;
        evt.Description = request.Description;
        evt.StartDate = request.StartDate.ToUniversalTime();
        evt.EndDate = request.EndDate?.ToUniversalTime();
        evt.Status = Enum.Parse<Domain.Enums.EventStatus>(request.Status);
        evt.ImageUrl = request.ImageUrl;
        evt.MaxParticipants = request.MaxParticipants;
        evt.Price = request.Price;
        evt.Category = request.Category;
        evt.VenueId = request.VenueId;
        evt.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Event updated successfully" });
    }

    [HttpDelete("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> DeleteEvent(Guid id)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        if (!User.IsInRole("Local") && !User.IsInRole("Admin"))
            return Forbid();

        var evt = await _context.Events.FirstOrDefaultAsync(e => e.Id == id && !e.IsDeleted);
        if (evt == null)
            return NotFound();

        // Verifica che l'utente sia il creatore
        if (evt.CreatedByUserId != userId)
            return Forbid();

        // Soft delete
        evt.IsDeleted = true;
        evt.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Event deleted successfully" });
    }

    [HttpGet("my-events")]
    [Authorize]
    public async Task<IActionResult> GetMyEvents()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var events = await _context.Events
            .Include(e => e.Venue)
            .Where(e => e.CreatedByUserId == userId && !e.IsDeleted)
            .Select(e => new
            {
                e.Id,
                e.Title,
                e.Description,
                e.StartDate,
                e.EndDate,
                e.Status,
                e.ImageUrl,
                e.MaxParticipants,
                e.Price,
                e.Category,
                e.VenueId,
                Venue = new
                {
                    e.Venue.Id,
                    e.Venue.Name,
                    e.Venue.City
                },
                e.CreatedByUserId
            })
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("cities")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetCities()
    {
        var cities = await _context.Venues
            .Where(v => !v.IsDeleted)
            .Select(v => v.City)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();

        return Ok(cities);
    }

    [HttpGet("categories")]
    [EnableRateLimiting("public")]
    public IActionResult GetCategories()
    {
        var categories = new[] { "Music", "Food & Drinks", "Sports", "Arts", "Technology", "Other" };
        return Ok(categories);
    }

    [HttpGet("{id}/stats")]
    public async Task<IActionResult> GetEventStats(Guid id)
    {
        var evt = await _context.Events
            .Include(e => e.Participations)
            .FirstOrDefaultAsync(e => e.Id == id && !e.IsDeleted);

        if (evt == null)
            return NotFound();

        var participations = await _context.EventParticipations
            .Where(ep => ep.EventId == id && !ep.IsDeleted)
            .ToListAsync();

        var stats = new
        {
            TotalParticipants = participations.Count,
            Going = participations.Count(p => p.Status == Domain.Enums.ParticipationStatus.Going),
            Interested = participations.Count(p => p.Status == Domain.Enums.ParticipationStatus.Interested),
            NotGoing = participations.Count(p => p.Status == Domain.Enums.ParticipationStatus.NotGoing),
            MaxParticipants = evt.MaxParticipants,
            AvailableSpots = evt.MaxParticipants.HasValue
                ? evt.MaxParticipants.Value - participations.Count(p => p.Status == Domain.Enums.ParticipationStatus.Going)
                : (int?)null
        };

        return Ok(stats);
    }

    [HttpGet("{id}/participants")]
    public async Task<IActionResult> GetEventParticipants(Guid id)
    {
        var eventExists = await _context.Events.AnyAsync(e => e.Id == id && !e.IsDeleted);
        if (!eventExists)
            return NotFound();

        var participants = await _context.EventParticipations
            .Where(ep => ep.EventId == id && !ep.IsDeleted)
            .Select(ep => new
            {
                ep.Id,
                ep.UserId,
                ep.Status,
                User = new
                {
                    Id = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.Id).FirstOrDefault(),
                    Email = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.Email).FirstOrDefault(),
                    FirstName = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.FirstName).FirstOrDefault(),
                    LastName = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.LastName).FirstOrDefault(),
                    ProfileImageUrl = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.ProfileImageUrl).FirstOrDefault()
                },
                ep.CreatedAt
            })
            .OrderBy(ep => ep.CreatedAt)
            .ToListAsync();

        return Ok(participants);
    }

}

public class CreateEventRequest
{
    [Required(ErrorMessage = "Title is required")]
    [MinLength(3, ErrorMessage = "Title must be at least 3 characters")]
    [MaxLength(200, ErrorMessage = "Title cannot exceed 200 characters")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required")]
    [MinLength(10, ErrorMessage = "Description must be at least 10 characters")]
    [MaxLength(2000, ErrorMessage = "Description cannot exceed 2000 characters")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "Start date is required")]
    public DateTime StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    [Required(ErrorMessage = "Status is required")]
    [RegularExpression("^(Draft|Published|Cancelled)$",
        ErrorMessage = "Status must be 'Draft', 'Published' or 'Cancelled'")]
    public string Status { get; set; } = "Published";

    [Url(ErrorMessage = "Image must be a valid URL")]
    public string? ImageUrl { get; set; }

    [Range(1, 100000, ErrorMessage = "Max participants must be between 1 and 100000")]
    public int? MaxParticipants { get; set; }

    [Range(0, 99999.99, ErrorMessage = "Price must be between 0 and 99999.99")]
    public decimal? Price { get; set; }

    [MaxLength(100, ErrorMessage = "Category cannot exceed 100 characters")]
    public string? Category { get; set; }

    [Required(ErrorMessage = "VenueId is required")]
    public Guid VenueId { get; set; }
}

public class UpdateEventRequest : CreateEventRequest { }