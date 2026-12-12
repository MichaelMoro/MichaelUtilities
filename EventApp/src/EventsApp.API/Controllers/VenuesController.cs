using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EventsApp.Infrastructure.Data;
using EventsApp.Domain.Entities;
using System.Security.Claims;
using System.ComponentModel.DataAnnotations;
using EventsApp.API.Services;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VenuesController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly SanitizerService _sanitizer;

    public VenuesController(ApplicationDbContext context, SanitizerService sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }

    [HttpGet]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetVenues()
    {
        var venues = await _context.Venues
            .Where(v => !v.IsDeleted)
            .Select(v => new
            {
                v.Id,
                v.Name,
                v.Description,
                v.Address,
                v.City,
                v.PostalCode,
                v.Latitude,
                v.Longitude,
                v.PhoneNumber,
                v.Website,
                v.LogoUrl,
                v.OwnerId
            })
            .ToListAsync();

        return Ok(venues);
    }

   [HttpGet("{id}")]
[EnableRateLimiting("public")]
public async Task<IActionResult> GetVenue(Guid id)
{
    var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);

    var venue = await _context.Venues
        .Where(v => v.Id == id && !v.IsDeleted)
        .Select(v => new
        {
            v.Id,
            v.Name,
            v.Description,
            v.Address,
            v.City,
            v.PostalCode,
            v.Latitude,
            v.Longitude,
            v.PhoneNumber,
            v.Website,
            v.LogoUrl,
            v.OwnerId,
            UpcomingEvents = v.Events
                .Where(e => !e.IsDeleted && e.StartDate >= today)
                .OrderBy(e => e.StartDate)
                .Select(e => new {
                    e.Id, e.Title, e.StartDate, e.ImageUrl, e.Price, e.Category
                }).ToList(),
            PastEvents = v.Events
                .Where(e => !e.IsDeleted && e.StartDate < today)
                .OrderByDescending(e => e.StartDate)
                .Select(e => new {
                    e.Id, e.Title, e.StartDate, e.ImageUrl, e.Price, e.Category
                }).ToList()
        })
        .FirstOrDefaultAsync();

    if (venue == null)
        return NotFound();

    return Ok(venue);
}

    [HttpPost]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> CreateVenue([FromBody] CreateVenueRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        request.Name = _sanitizer.SanitizeRequired(request.Name);
        request.Description = _sanitizer.SanitizeRequired(request.Description);
        request.Address = _sanitizer.SanitizeRequired(request.Address);
        request.City = _sanitizer.SanitizeRequired(request.City);
        request.PostalCode = _sanitizer.Sanitize(request.PostalCode);
        request.City = System.Globalization.CultureInfo.CurrentCulture.TextInfo.ToTitleCase(request.City.ToLower().Trim());

        var venue = new Venue
        {
            Id = Guid.NewGuid(),
            Name = request.Name,
            Description = request.Description,
            Address = request.Address,
            City = request.City,
            PostalCode = request.PostalCode,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            PhoneNumber = request.PhoneNumber,
            Website = request.Website,
            LogoUrl = request.LogoUrl,
            OwnerId = userId,
            CreatedAt = DateTime.UtcNow,
            IsDeleted = false
        };

        _context.Venues.Add(venue);
        await _context.SaveChangesAsync();

        return Ok(new { id = venue.Id, message = "Venue created successfully" });
    }

    [HttpPut("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> UpdateVenue(Guid id, [FromBody] UpdateVenueRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var venue = await _context.Venues.FirstOrDefaultAsync(v => v.Id == id && !v.IsDeleted);
        if (venue == null)
            return NotFound();

        // Verifica che l'utente sia il proprietario
        if (venue.OwnerId != userId)
            return Forbid();

        request.Name = _sanitizer.SanitizeRequired(request.Name);
        request.Description = _sanitizer.SanitizeRequired(request.Description);
        request.Address = _sanitizer.SanitizeRequired(request.Address);
        request.City = _sanitizer.SanitizeRequired(request.City);
        request.PostalCode = _sanitizer.Sanitize(request.PostalCode);
        request.City = System.Globalization.CultureInfo.CurrentCulture.TextInfo.ToTitleCase(request.City.ToLower().Trim());

        venue.Name = request.Name;
        venue.Description = request.Description;
        venue.Address = request.Address;
        venue.City = request.City;
        venue.PostalCode = request.PostalCode;
        venue.Latitude = request.Latitude;
        venue.Longitude = request.Longitude;
        venue.PhoneNumber = request.PhoneNumber;
        venue.Website = request.Website;
        venue.LogoUrl = request.LogoUrl;
        venue.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Venue updated successfully" });
    }

    [HttpDelete("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> DeleteVenue(Guid id)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var venue = await _context.Venues.FirstOrDefaultAsync(v => v.Id == id && !v.IsDeleted);
        if (venue == null)
            return NotFound();

        // Verifica che l'utente sia il proprietario
        if (venue.OwnerId != userId)
            return Forbid();

        // Soft delete
        venue.IsDeleted = true;
        venue.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Venue deleted successfully" });
    }

    [HttpGet("my-venues")]
    [Authorize]
    public async Task<IActionResult> GetMyVenues()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var venues = await _context.Venues
            .Where(v => v.OwnerId == userId && !v.IsDeleted)
            .Select(v => new
            {
                v.Id,
                v.Name,
                v.Description,
                v.Address,
                v.City,
                v.PostalCode,
                v.Latitude,
                v.Longitude,
                v.PhoneNumber,
                v.Website,
                v.LogoUrl
            })
            .ToListAsync();

        return Ok(venues);
    }

    [HttpGet("{id}/past-events")]
    public async Task<IActionResult> GetPastEvents(Guid id)
    {
        var today = DateTime.SpecifyKind(DateTime.Today, DateTimeKind.Utc);

        var pastEvents = await _context.Events
            .Where(e =>
                e.VenueId == id &&
                !e.IsDeleted &&
                e.StartDate < today &&
                (e.EndDate == null || e.EndDate.Value < today))
            .OrderByDescending(e => e.StartDate)
            .Select(e => new
            {
                e.Id,
                e.Title,
                e.Description,
                e.StartDate,
                e.EndDate,
                e.ImageUrl,
                e.Price,
                e.Category,
                e.Status
            })
            .ToListAsync();

        return Ok(pastEvents);
    }
}

public class CreateVenueRequest
{
    [Required(ErrorMessage = "Name is required")]
    [MinLength(2, ErrorMessage = "Name must be at least 2 characters")]
    [MaxLength(200, ErrorMessage = "Name cannot exceed 200 characters")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000, ErrorMessage = "Description cannot exceed 1000 characters")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "Address is required")]
    [MaxLength(300, ErrorMessage = "Address cannot exceed 300 characters")]
    public string Address { get; set; } = string.Empty;

    [Required(ErrorMessage = "City is required")]
    [MaxLength(100, ErrorMessage = "City cannot exceed 100 characters")]
    public string City { get; set; } = string.Empty;

    [MaxLength(20, ErrorMessage = "Postal code cannot exceed 20 characters")]
    public string? PostalCode { get; set; }

    [Range(-90.0, 90.0, ErrorMessage = "Latitude must be between -90 and 90")]
    public double Latitude { get; set; }

    [Range(-180.0, 180.0, ErrorMessage = "Longitude must be between -180 and 180")]
    public double Longitude { get; set; }

    [Phone(ErrorMessage = "Invalid phone number format")]
    [MaxLength(20, ErrorMessage = "Phone number cannot exceed 20 characters")]
    public string? PhoneNumber { get; set; }

    [RegularExpression(
        @"^(https?://)?([a-zA-Z0-9\-]+\.)+[a-zA-Z]{2,}(/.*)?$",
        ErrorMessage = "Inserisci un URL valido (es. www.sito.com o https://sito.com)")]
    [MaxLength(200, ErrorMessage = "Website URL cannot exceed 200 characters")]
    public string? Website { get; set; }

    [MaxLength(500, ErrorMessage = "Logo URL cannot exceed 500 characters")]
    public string? LogoUrl { get; set; }
}

public class UpdateVenueRequest : CreateVenueRequest { }