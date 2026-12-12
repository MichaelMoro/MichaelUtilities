using System.Net;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace EventsApp.API.Extensions;

public static class RateLimitingExtensions
{
    public static IServiceCollection AddRateLimitingPolicies(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            // Risposta standard quando il limite viene superato
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
            {
                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.HttpContext.Response.ContentType = "application/json";

                var retryAfter = context.Lease.TryGetMetadata(
                    MetadataName.RetryAfter, out var retryAfterValue)
                    ? (int)retryAfterValue.TotalSeconds
                    : 60;

                await context.HttpContext.Response.WriteAsJsonAsync(new
                {
                    message = "Too many requests. Please slow down.",
                    retryAfterSeconds = retryAfter
                }, cancellationToken);
            };

            // ─────────────────────────────────────────────
            // POLICY: Login — 5 tentativi per minuto per IP
            // Protegge da brute force password
            // ─────────────────────────────────────────────
            options.AddFixedWindowLimiter("login", limiterOptions =>
            {
                limiterOptions.PermitLimit = 5;
                limiterOptions.Window = TimeSpan.FromMinutes(1);
                limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
                limiterOptions.QueueLimit = 0; // nessuna coda — rifiuta subito
            });

            // ─────────────────────────────────────────────
            // POLICY: Register — 3 registrazioni per minuto per IP
            // Protegge da spam account
            // ─────────────────────────────────────────────
            options.AddFixedWindowLimiter("register", limiterOptions =>
            {
                limiterOptions.PermitLimit = 3;
                limiterOptions.Window = TimeSpan.FromMinutes(1);
                limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
                limiterOptions.QueueLimit = 0;
            });

            // ─────────────────────────────────────────────
            // POLICY: Upload — 10 upload per minuto per utente
            // Protegge da abuse storage
            // ─────────────────────────────────────────────
            options.AddFixedWindowLimiter("upload", limiterOptions =>
            {
                limiterOptions.PermitLimit = 10;
                limiterOptions.Window = TimeSpan.FromMinutes(1);
                limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
                limiterOptions.QueueLimit = 0;
            });

            // ─────────────────────────────────────────────
            // POLICY: Authenticated — 60 req/min per userId
            // Per endpoint autenticati generici (write operations)
            // ─────────────────────────────────────────────
            options.AddSlidingWindowLimiter("authenticated", limiterOptions =>
            {
                limiterOptions.PermitLimit = 60;
                limiterOptions.Window = TimeSpan.FromMinutes(1);
                limiterOptions.SegmentsPerWindow = 6; // finestra da 10 secondi
                limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
                limiterOptions.QueueLimit = 0;
            });

            // ─────────────────────────────────────────────
            // POLICY: Public — 100 req/min per IP
            // Per GET pubblici (lista eventi, mappa, ecc.)
            // ─────────────────────────────────────────────
            options.AddSlidingWindowLimiter("public", limiterOptions =>
            {
                limiterOptions.PermitLimit = 100;
                limiterOptions.Window = TimeSpan.FromMinutes(1);
                limiterOptions.SegmentsPerWindow = 6;
                limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
                limiterOptions.QueueLimit = 0;
            });
        });

        return services;
    }

    // Helper per estrarre la chiave di rate limiting
    // Per endpoint autenticati usa userId (più preciso dell'IP)
    // Per endpoint pubblici/auth usa IP
    public static string GetClientKey(HttpContext context)
    {
        var userId = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!string.IsNullOrEmpty(userId))
            return $"user_{userId}";

        var ipAddress = context.Connection.RemoteIpAddress;

        // Gestisce proxy/load balancer
        if (context.Request.Headers.TryGetValue("X-Forwarded-For", out var forwardedFor))
        {
            var ip = forwardedFor.ToString().Split(',').FirstOrDefault()?.Trim();
            if (!string.IsNullOrEmpty(ip))
                return $"ip_{ip}";
        }

        return $"ip_{ipAddress}";
    }
}