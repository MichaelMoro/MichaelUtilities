using EventsApp.Domain.Common;
using EventsApp.Domain.Enums;

namespace EventsApp.Domain.Entities;

public class Notification : BaseEntity
{
    public Guid UserId { get; set; }
    public NotificationType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsRead { get; set; } = false;
    public Guid? RelatedEntityId { get; set; } // ID evento, amicizia, ecc.
    public string? RelatedEntityType { get; set; } // "Event", "Friendship"
}