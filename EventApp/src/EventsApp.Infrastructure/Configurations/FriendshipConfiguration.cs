using EventsApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventsApp.Infrastructure.Configurations;

public class FriendshipConfiguration : IEntityTypeConfiguration<Friendship>
{
    public void Configure(EntityTypeBuilder<Friendship> builder)
    {
        builder.ToTable("Friendships");

        builder.HasKey(f => f.Id);

        builder.Property(f => f.IsAccepted)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(f => f.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("NOW()");

        // Indice univoco per evitare richieste di amicizia duplicate
        builder.HasIndex(f => new { f.RequesterId, f.AddresseeId })
            .IsUnique();

        // Query filter per soft delete
        builder.HasQueryFilter(f => !f.IsDeleted);
    }
}