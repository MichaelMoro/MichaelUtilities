using Microsoft.AspNetCore.Identity;
using EventsApp.Domain.Entities;

namespace EventsApp.Infrastructure.Identity;

public class ApplicationUser : IdentityUser<Guid>
{
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public string? City { get; set; }
    public string? ProfileImageUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }


    // Navigation properties
    public virtual ICollection<Event> CreatedEvents { get; set; } = new List<Event>();
    public virtual ICollection<EventParticipation> EventParticipations { get; set; } = new List<EventParticipation>();
    public virtual ICollection<Friendship> InitiatedFriendships { get; set; } = new List<Friendship>();
    public virtual ICollection<Friendship> ReceivedFriendships { get; set; } = new List<Friendship>();
    public virtual Venue? Venue { get; set; }
}