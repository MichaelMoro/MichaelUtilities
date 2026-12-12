using EventsApp.Domain.Enums;

namespace EventsApp.Application.Interfaces;

public interface INotificationService
{
    Task CreateNotificationAsync(Guid userId, NotificationType type, string title, string message, Guid? relatedEntityId = null, string? relatedEntityType = null);
    Task CreateFriendRequestNotificationAsync(Guid addresseeId, Guid requesterId, Guid friendshipId);
    Task CreateFriendAcceptedNotificationAsync(Guid requesterId, Guid addresseeId);
    Task CreateFriendEventParticipationNotificationAsync(Guid userId, Guid friendId, Guid eventId, string eventTitle);
}