using EventsApp.Domain.Common;

namespace EventsApp.Domain.Entities;

public class Venue : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string? PostalCode { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Website { get; set; }
    public string? LogoUrl { get; set; }

    // Foreign Key
    public Guid OwnerId { get; set; }

    public virtual ICollection<Event> Events { get; set; } = new List<Event>();
}