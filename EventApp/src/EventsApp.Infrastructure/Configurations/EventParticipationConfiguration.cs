using EventsApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventsApp.Infrastructure.Configurations;

public class EventParticipationConfiguration : IEntityTypeConfiguration<EventParticipation>
{
    public void Configure(EntityTypeBuilder<EventParticipation> builder)
    {
        builder.ToTable("EventParticipations");

        builder.HasKey(ep => ep.Id);

        builder.Property(ep => ep.Status)
            .IsRequired()
            .HasConversion<string>();

        builder.Property(ep => ep.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("NOW()");

        // Relationships
        builder.HasOne(ep => ep.Event)
            .WithMany(e => e.Participations)
            .HasForeignKey(ep => ep.EventId)
            .OnDelete(DeleteBehavior.Cascade);

        // Indice univoco per evitare partecipazioni duplicate
        builder.HasIndex(ep => new { ep.EventId, ep.UserId })
            .IsUnique();

        // Query filter per soft delete
        builder.HasQueryFilter(ep => !ep.IsDeleted);
    }
}