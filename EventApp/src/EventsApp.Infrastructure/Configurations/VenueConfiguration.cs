using EventsApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace EventsApp.Infrastructure.Configurations;

public class VenueConfiguration : IEntityTypeConfiguration<Venue>
{
    public void Configure(EntityTypeBuilder<Venue> builder)
    {
        builder.ToTable("Venues");

        builder.HasKey(v => v.Id);

        builder.Property(v => v.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(v => v.Description)
            .IsRequired()
            .HasMaxLength(1000);

        builder.Property(v => v.Address)
            .IsRequired()
            .HasMaxLength(300);

        builder.Property(v => v.City)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(v => v.PostalCode)
            .HasMaxLength(20);

        builder.Property(v => v.PhoneNumber)
            .HasMaxLength(20);

        builder.Property(v => v.Website)
            .HasMaxLength(200);

        builder.Property(v => v.Latitude)
            .IsRequired()
            .HasPrecision(10, 7);

        builder.Property(v => v.Longitude)
            .IsRequired()
            .HasPrecision(10, 7);

        builder.Property(v => v.CreatedAt)
            .IsRequired()
            .HasDefaultValueSql("NOW()");

        // Query filter per soft delete
        builder.HasQueryFilter(v => !v.IsDeleted);
    }
}