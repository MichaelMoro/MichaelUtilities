using System.ComponentModel.DataAnnotations;

namespace EventsApp.Application.DTOs;

public class UpdateUserProfileDto
{
    [MaxLength(100, ErrorMessage = "First name cannot exceed 100 characters")]
    public string? FirstName { get; set; }

    [MaxLength(100, ErrorMessage = "Last name cannot exceed 100 characters")]
    public string? LastName { get; set; }

    [MaxLength(100)]
    public string? City { get; set; }

    [MaxLength(500, ErrorMessage = "Profile image URL cannot exceed 500 characters")]
    public string? ProfileImageUrl { get; set; }
}