using EventsApp.Domain.Common;
using EventsApp.Domain.Enums;

namespace EventsApp.Domain.Entities;

public class Event : BaseEntity
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public EventStatus Status { get; set; }
    public string? ImageUrl { get; set; }
    public int? MaxParticipants { get; set; }
    public decimal? Price { get; set; }
    public string? Category { get; set; }

    // Foreign Keys
    public Guid VenueId { get; set; }
    public Guid CreatedByUserId { get; set; }

    // Navigation properties
    public virtual Venue Venue { get; set; } = null!;
    public virtual ICollection<EventParticipation> Participations { get; set; } = new List<EventParticipation>();
}