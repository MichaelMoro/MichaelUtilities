using System.Text.Encodings.Web;

namespace EventsApp.API.Services;

/// <summary>
/// Sanitizza campi testo libero contro XSS usando HtmlEncoder built-in di .NET.
/// Da usare sui campi testo libero prima di salvare nel DB.
/// Non usare su URL, email, enum o numeri.
/// </summary>
public class SanitizerService
{
    private readonly HtmlEncoder _encoder;

    public SanitizerService(HtmlEncoder encoder)
    {
        _encoder = encoder;
    }

    /// <summary>
    /// Sanitizza una stringa nullable. Restituisce null se l'input è null.
    /// Fa anche trim del whitespace.
    /// </summary>
    public string? Sanitize(string? input)
    {
        if (input is null) return null;

        var trimmed = input.Trim();
        return string.IsNullOrEmpty(trimmed) ? trimmed : _encoder.Encode(trimmed);
    }

    /// <summary>
    /// Sanitizza una stringa non-nullable.
    /// </summary>
    public string SanitizeRequired(string input)
    {
        return _encoder.Encode(input.Trim());
    }
}