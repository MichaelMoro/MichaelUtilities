using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using EventsApp.Infrastructure.Data;
using EventsApp.Domain.Entities;
using System.Security.Claims;
using EventsApp.Application.Interfaces;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FriendshipsController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly INotificationService _notificationService;

    public FriendshipsController(ApplicationDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    // Invia richiesta di amicizia
    [HttpPost]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> SendFriendRequest([FromBody] SendFriendRequestDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        if (userId == dto.AddresseeId)
            return BadRequest(new { message = "Cannot send friend request to yourself" });

        // Verifica che l'utente destinatario esista
        var addresseeExists = await _context.Users.AnyAsync(u => u.Id == dto.AddresseeId);
        if (!addresseeExists)
            return NotFound(new { message = "User not found" });

        // Verifica se esiste già una richiesta (anche cancellata)
        var existingFriendship = await _context.Friendships
            .IgnoreQueryFilters()  // IMPORTANTE: ignora il filtro IsDeleted
            .FirstOrDefaultAsync(f =>
                (f.RequesterId == userId && f.AddresseeId == dto.AddresseeId) ||
                (f.RequesterId == dto.AddresseeId && f.AddresseeId == userId));

        if (existingFriendship != null)
        {
            if (!existingFriendship.IsDeleted)
            {
                return BadRequest(new { message = "Friendship request already exists" });
            }

            // Ripristina la friendship cancellata
            existingFriendship.IsDeleted = false;
            existingFriendship.IsAccepted = false;
            existingFriendship.RequesterId = userId;
            existingFriendship.AddresseeId = dto.AddresseeId;
            existingFriendship.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            await _notificationService.CreateFriendRequestNotificationAsync(dto.AddresseeId, userId, existingFriendship.Id);

            return Ok(new { message = "Friend request sent successfully" });
        }

        // Crea nuova friendship
        var friendship = new Friendship
        {
            Id = Guid.NewGuid(),
            RequesterId = userId,
            AddresseeId = dto.AddresseeId,
            IsAccepted = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.Friendships.Add(friendship);
        await _context.SaveChangesAsync();
        await _notificationService.CreateFriendRequestNotificationAsync(dto.AddresseeId, userId, friendship.Id);

        return Ok(new { message = "Friend request sent successfully" });
    }

    // Accetta richiesta di amicizia
    [HttpPut("{friendshipId}/accept")]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> AcceptFriendRequest(Guid friendshipId)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var friendship = await _context.Friendships
            .FirstOrDefaultAsync(f => f.Id == friendshipId && !f.IsDeleted);

        if (friendship == null)
            return NotFound();

        // Solo il destinatario può accettare
        if (friendship.AddresseeId != userId)
            return Forbid();

        friendship.IsAccepted = true;
        friendship.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        await _notificationService.CreateFriendAcceptedNotificationAsync(friendship.RequesterId, userId);

        return Ok(new { message = "Friend request accepted" });
    }

    // Rifiuta o rimuovi amicizia
    [HttpDelete("{friendshipId}")]
    [EnableRateLimiting("authenticated")]
    public async Task<IActionResult> RemoveFriendship(Guid friendshipId)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var friendship = await _context.Friendships
            .FirstOrDefaultAsync(f => f.Id == friendshipId && !f.IsDeleted);

        if (friendship == null)
            return NotFound();

        // Solo i due utenti coinvolti possono rimuovere
        if (friendship.RequesterId != userId && friendship.AddresseeId != userId)
            return Forbid();

        friendship.IsDeleted = true;
        friendship.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Friendship removed" });
    }

    // Lista amici accettati
    [HttpGet("my-friends")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetMyFriends()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var friendships = await _context.Friendships
            .Where(f =>
                (f.RequesterId == userId || f.AddresseeId == userId) &&
                f.IsAccepted &&
                !f.IsDeleted)
            .ToListAsync();

        var friends = friendships.Select(f => new
        {
            FriendshipId = f.Id,  // AGGIUNGI QUESTO
            FriendId = f.RequesterId == userId ? f.AddresseeId : f.RequesterId,
            User = _context.Users
                .Where(u => u.Id == (f.RequesterId == userId ? f.AddresseeId : f.RequesterId))
                .Select(u => new
                {
                    u.Id,
                    u.Email,
                    u.FirstName,
                    u.LastName,
                    u.ProfileImageUrl
                })
                .FirstOrDefault()
        }).ToList();

        return Ok(friends);
    }

    // Richieste pendenti ricevute
    [HttpGet("pending-requests")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetPendingRequests()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        var requests = await _context.Friendships
            .Where(f => f.AddresseeId == userId && !f.IsAccepted && !f.IsDeleted)
            .Select(f => new
            {
                f.Id,
                Requester = new
                {
                    f.RequesterId,
                    Email = _context.Users.Where(u => u.Id == f.RequesterId).Select(u => u.Email).FirstOrDefault(),
                    FirstName = _context.Users.Where(u => u.Id == f.RequesterId).Select(u => u.FirstName).FirstOrDefault(),
                    LastName = _context.Users.Where(u => u.Id == f.RequesterId).Select(u => u.LastName).FirstOrDefault(),
                    ProfileImageUrl = _context.Users.Where(u => u.Id == f.RequesterId).Select(u => u.ProfileImageUrl).FirstOrDefault()
                },
                f.CreatedAt
            })
            .ToListAsync();

        return Ok(requests);
    }

    // Eventi a cui partecipano i miei amici
    [HttpGet("friends-events")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> GetFriendsEvents()
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        // Trova tutti gli amici
        var friendships = await _context.Friendships
            .Where(f =>
                (f.RequesterId == userId || f.AddresseeId == userId) &&
                f.IsAccepted &&
                !f.IsDeleted)
            .ToListAsync();

        var friendIds = friendships.Select(f =>
            f.RequesterId == userId ? f.AddresseeId : f.RequesterId).ToList();

        // Trova eventi a cui partecipano gli amici
        var friendsEvents = await _context.EventParticipations
            .Include(ep => ep.Event)
                .ThenInclude(e => e.Venue)
            .Where(ep =>
                friendIds.Contains(ep.UserId) &&
                !ep.IsDeleted &&
                !ep.Event.IsDeleted &&
                ep.Event.Status == Domain.Enums.EventStatus.Published)
            .Select(ep => new
            {
                ep.EventId,
                Event = new
                {
                    ep.Event.Id,
                    ep.Event.Title,
                    ep.Event.Description,
                    ep.Event.StartDate,
                    ep.Event.ImageUrl,
                    ep.Event.Price,
                    Venue = new
                    {
                        ep.Event.Venue.Name,
                        ep.Event.Venue.City
                    }
                },
                Friend = new
                {
                    ep.UserId,
                    Email = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.Email).FirstOrDefault(),
                    FirstName = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.FirstName).FirstOrDefault(),
                    LastName = _context.Users.Where(u => u.Id == ep.UserId).Select(u => u.LastName).FirstOrDefault()
                },
                ep.Status
            })
            .OrderBy(ep => ep.Event.StartDate)
            .ToListAsync();

        return Ok(friendsEvents);
    }

    // Cerca utenti per email
    // Cerca utenti per nome e cognome
    [HttpGet("search")]
    [EnableRateLimiting("public")]
    public async Task<IActionResult> SearchUsers([FromQuery] string name)
    {
        var userId = GetCurrentUserId();
        if (userId == Guid.Empty)
            return Unauthorized();

        if (string.IsNullOrWhiteSpace(name))
            return BadRequest(new { message = "Name is required" });

        if (name.Length < 2)
            return BadRequest(new { message = "Search term must be at least 2 characters" });

        if (name.Length > 100)
            return BadRequest(new { message = "Search term cannot exceed 100 characters" });

        var users = await _context.Users
    .Where(u =>
        u.Id != userId &&
        !u.IsDeleted &&
        (
            (u.FirstName + " " + u.LastName).ToLower().Contains(name.ToLower()) ||
            u.FirstName.ToLower().Contains(name.ToLower()) ||
            u.LastName.ToLower().Contains(name.ToLower())
        ))
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.ProfileImageUrl,
                FriendshipStatus = _context.Friendships
                    .Where(f =>
                        ((f.RequesterId == userId && f.AddresseeId == u.Id) ||
                         (f.RequesterId == u.Id && f.AddresseeId == userId)) &&
                        !f.IsDeleted)
                    .Select(f => new
                    {
                        f.Id,
                        f.IsAccepted,
                        IsSentByMe = f.RequesterId == userId
                    })
                    .FirstOrDefault()
            })
            .Take(10)
            .ToListAsync();

        return Ok(users);
    }


}


public class SendFriendRequestDto
{
    [Required(ErrorMessage = "AddresseeId is required")]
    public Guid AddresseeId { get; set; }
}

