using EventsApp.Domain.Common;

namespace EventsApp.Domain.Entities;

public class Friendship : BaseEntity
{
    public bool IsAccepted { get; set; }

    // Foreign Keys
    public Guid RequesterId { get; set; }
    public Guid AddresseeId { get; set; }
}