using EventsApp.Domain.Common;

namespace EventsApp.Domain.Entities;

public class Review : BaseEntity
{
    public Guid EventId { get; set; }
    public Guid UserId { get; set; }
    public int Rating { get; set; } // 1-5 stelle
    public string? Comment { get; set; }

    // Navigation properties
    public virtual Event Event { get; set; } = null!;
}