using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UploadController : ControllerBase
{
    private readonly IWebHostEnvironment _environment;
    private readonly long _maxFileSize = 5 * 1024 * 1024; // 5MB
    private readonly string[] _allowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };

    public UploadController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    [HttpPost("event")]
    [EnableRateLimiting("upload")]
    public async Task<IActionResult> UploadEventImage(IFormFile file)
    {
        return await UploadImage(file, "events");
    }

    [HttpPost("venue")]
    [EnableRateLimiting("upload")]
    public async Task<IActionResult> UploadVenueImage(IFormFile file)
    {
        return await UploadImage(file, "venues");
    }

    [HttpPost("user")]
    [EnableRateLimiting("upload")]
    public async Task<IActionResult> UploadUserImage(IFormFile file)
    {
        return await UploadImage(file, "users");
    }

    private async Task<IActionResult> UploadImage(IFormFile file, string folder)
    {
        try
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { message = "No file uploaded" });

            if (file.Length > _maxFileSize)
                return BadRequest(new { message = "File size exceeds 5MB limit" });

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!_allowedExtensions.Contains(extension))
                return BadRequest(new { message = "Invalid file type. Only images are allowed" });

            // Leggi i magic bytes per verificare il formato reale
            using var stream = file.OpenReadStream();
            var isValidImage = await IsValidImageAsync(stream, extension);
            if (!isValidImage)
                return BadRequest(new { message = "File content does not match its extension. Only real images are allowed." });

            // Risetta la posizione dello stream per il salvataggio
            stream.Position = 0;

            var fileName = $"{Guid.NewGuid()}{extension}";
            var uploadsFolder = Path.Combine(_environment.WebRootPath, "uploads", folder);

            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            var filePath = Path.Combine(uploadsFolder, fileName);

            using var fileStream = new FileStream(filePath, FileMode.Create);
            await stream.CopyToAsync(fileStream);

            var imageUrl = $"{Request.Scheme}://{Request.Host}/uploads/{folder}/{fileName}";
            return Ok(new { imageUrl });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error uploading file", error = ex.Message });
        }
    }

    private static async Task<bool> IsValidImageAsync(Stream stream, string extension)
    {
        // Leggi i primi 12 bytes — sufficienti per tutti i formati
        var header = new byte[12];
        var bytesRead = await stream.ReadAsync(header, 0, 12);

        if (bytesRead < 4)
            return false;

        return extension switch
        {
            ".jpg" or ".jpeg" => IsJpeg(header),
            ".png" => IsPng(header),
            ".gif" => IsGif(header),
            ".webp" => IsWebp(header, bytesRead),
            _ => false
        };
    }

    private static bool IsJpeg(byte[] h) =>
        h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF;

    private static bool IsPng(byte[] h) =>
        h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47 &&
        h[4] == 0x0D && h[5] == 0x0A && h[6] == 0x1A && h[7] == 0x0A;

    private static bool IsGif(byte[] h) =>
        h[0] == 0x47 && h[1] == 0x49 && h[2] == 0x46 && h[3] == 0x38;

    private static bool IsWebp(byte[] h, int bytesRead) =>
        bytesRead >= 12 &&
        h[0] == 0x52 && h[1] == 0x49 && h[2] == 0x46 && h[3] == 0x46 && // RIFF
        h[8] == 0x57 && h[9] == 0x45 && h[10] == 0x42 && h[11] == 0x50;  // WEBP

    [HttpDelete]
    public IActionResult DeleteImage([FromQuery] string imageUrl)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(imageUrl))
                return BadRequest(new { message = "Image URL is required" });

            var uri = new Uri(imageUrl);
            var fileName = Path.GetFileName(uri.LocalPath);
            var folder = Path.GetFileName(Path.GetDirectoryName(uri.LocalPath));

            var filePath = Path.Combine(_environment.WebRootPath, "uploads", folder!, fileName);

            if (System.IO.File.Exists(filePath))
            {
                System.IO.File.Delete(filePath);
                return Ok(new { message = "Image deleted successfully" });
            }

            return NotFound(new { message = "Image not found" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error deleting file", error = ex.Message });
        }
    }
}
