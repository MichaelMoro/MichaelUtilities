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
public class ReviewsController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly SanitizerService _sanitizer;

    public ReviewsController(ApplicationDbContext context, SanitizerService sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }

    [HttpGet("event/{eventId}")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetEventReviews(Guid eventId)
    {
        var reviews = await _context.Reviews
            .Where(r => r.EventId == eventId && !r.IsDeleted)
            .Select(r => new
            {
                r.Id,
                r.Rating,
                r.Comment,
                r.CreatedAt,
                User = new
                {
                    UserId = r.UserId,
                    Email = _context.Users.Where(u => u.Id == r.UserId).Select(u => u.Email).FirstOrDefault(),
                    FirstName = _context.Users.Where(u => u.Id == r.UserId).Select(u => u.FirstName).FirstOrDefault(),
                    LastName = _context.Users.Where(u => u.Id == r.UserId).Select(u => u.LastName).FirstOrDefault(),
                    ProfileImageUrl = _context.Users.Where(u => u.Id == r.UserId).Select(u => u.ProfileImageUrl).FirstOrDefault()
                }
            })
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var averageRating = reviews.Any() ? reviews.Average(r => r.Rating) : 0;

        return Ok(new
        {
            reviews,
            averageRating,
            totalReviews = reviews.Count
        });
    }

    [HttpPost]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var eventExists = await _context.Events.AnyAsync(e => e.Id == request.EventId && !e.IsDeleted);
        if (!eventExists)
            return NotFound(new { message = "Event not found" });

        request.Comment = _sanitizer.Sanitize(request.Comment);

        var existingReview = await _context.Reviews
        .IgnoreQueryFilters() // <-- cerca anche quelle deleted
        .FirstOrDefaultAsync(r => r.EventId == request.EventId && r.UserId == userId);

        if (existingReview != null)
        {
            if (existingReview.IsDeleted)
            {
                // Ripristina la review esistente invece di crearne una nuova
                existingReview.Rating = request.Rating;
                existingReview.Comment = request.Comment;
                existingReview.IsDeleted = false;
                existingReview.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();

                return Ok(new { message = "Review restored and updated successfully", reviewId = existingReview.Id });
            }
            else
            {
                // Esiste già una review attiva
                return BadRequest(new { message = "You have already reviewed this event" });
            }
        }

        var review = new Review
        {
            Id = Guid.NewGuid(),
            EventId = request.EventId,
            UserId = userId,
            Rating = request.Rating,
            Comment = request.Comment,
            CreatedAt = DateTime.UtcNow
        };

        _context.Reviews.Add(review);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Review created successfully", reviewId = review.Id });
    }

    [HttpPut("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> UpdateReview(Guid id, [FromBody] UpdateReviewRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var review = await _context.Reviews
            .FirstOrDefaultAsync(r => r.Id == id && !r.IsDeleted);

        if (review == null)
            return NotFound();

        if (review.UserId != userId)
            return Forbid();

        request.Comment = _sanitizer.Sanitize(request.Comment);

        review.Rating = request.Rating;
        review.Comment = request.Comment;
        review.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Review updated successfully" });
    }

    [HttpDelete("{id}")]
    [Authorize]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> DeleteReview(Guid id)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var review = await _context.Reviews
            .FirstOrDefaultAsync(r => r.Id == id && !r.IsDeleted);

        if (review == null)
            return NotFound();

        if (review.UserId != userId)
            return Forbid();

        review.IsDeleted = true;
        review.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Review deleted successfully" });
    }
}

public class CreateReviewRequest
{
    [Required(ErrorMessage = "EventId is required")]
    public Guid EventId { get; set; }

    [Required(ErrorMessage = "Rating is required")]
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5")]
    public int Rating { get; set; }

    [MaxLength(500, ErrorMessage = "Comment cannot exceed 500 characters")]
    public string? Comment { get; set; }
}

public class UpdateReviewRequest
{
    [Required(ErrorMessage = "Rating is required")]
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5")]
    public int Rating { get; set; }

    [MaxLength(500, ErrorMessage = "Comment cannot exceed 500 characters")]
    public string? Comment { get; set; }
}