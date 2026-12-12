using EventsApp.Domain.Common;
using EventsApp.Domain.Enums;

namespace EventsApp.Domain.Entities;

public class EventParticipation : BaseEntity
{
    public ParticipationStatus Status { get; set; }

    // Foreign Keys
    public Guid EventId { get; set; }
    public Guid UserId { get; set; }

    // Navigation properties
    public virtual Event Event { get; set; } = null!;
}