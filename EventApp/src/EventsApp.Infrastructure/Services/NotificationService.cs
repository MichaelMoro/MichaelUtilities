using EventsApp.Application.Interfaces;
using EventsApp.Domain.Entities;
using EventsApp.Domain.Enums;
using EventsApp.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace EventsApp.Infrastructure.Services;

public class NotificationService : INotificationService
{
    private readonly ApplicationDbContext _context;

    public NotificationService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task CreateNotificationAsync(Guid userId, NotificationType type, string title, string message, Guid? relatedEntityId = null, string? relatedEntityType = null)
    {
        var notification = new Notification
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Type = type,
            Title = title,
            Message = message,
            IsRead = false,
            RelatedEntityId = relatedEntityId,
            RelatedEntityType = relatedEntityType,
            CreatedAt = DateTime.UtcNow
        };

        _context.Notifications.Add(notification);
        await _context.SaveChangesAsync();
    }

    public async Task CreateFriendRequestNotificationAsync(Guid addresseeId, Guid requesterId, Guid friendshipId)
    {
        var requester = await _context.Users.FindAsync(requesterId);
        var requesterName = $"{requester?.FirstName ?? requester?.Email ?? "Qualcuno"}";

        await CreateNotificationAsync(
            addresseeId,
            NotificationType.FriendRequest,
            "Nuova richiesta di amicizia",
            $"{requesterName} ti ha inviato una richiesta di amicizia",
            friendshipId,
            "Friendship"
        );
    }

    public async Task CreateFriendAcceptedNotificationAsync(Guid requesterId, Guid addresseeId)
    {
        var addressee = await _context.Users.FindAsync(addresseeId);
        var addresseeName = $"{addressee?.FirstName ?? addressee?.Email ?? "Qualcuno"}";

        await CreateNotificationAsync(
            requesterId,
            NotificationType.FriendRequestAccepted,
            "Richiesta di amicizia accettata",
            $"{addresseeName} ha accettato la tua richiesta di amicizia",
            addresseeId,
            "User"
        );
    }

    public async Task CreateFriendEventParticipationNotificationAsync(Guid userId, Guid friendId, Guid eventId, string eventTitle)
    {
        var friend = await _context.Users.FindAsync(friendId);
        var friendName = $"{friend?.FirstName ?? friend?.Email ?? "Un amico"}";

        await CreateNotificationAsync(
            userId,
            NotificationType.FriendEventParticipation,
            "Un amico partecipa a un evento",
            $"{friendName} partecipa a '{eventTitle}'",
            eventId,
            "Event"
        );
    }
}