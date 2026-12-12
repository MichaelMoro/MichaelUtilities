using Microsoft.AspNetCore.Diagnostics;
using System.Net;
using System.Text.Json;

namespace EventsApp.API.Middleware;

public class GlobalExceptionHandler : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext context,
        Exception exception,
        CancellationToken cancellationToken)
    {
        _logger.LogError(exception,
            "Unhandled exception. Method: {Method} Path: {Path} TraceId: {TraceId}",
            context.Request.Method,
            context.Request.Path,
            context.TraceIdentifier);

        var (statusCode, message) = exception switch
        {
            ArgumentNullException      => (HttpStatusCode.BadRequest, "Invalid request data."),
            ArgumentException          => (HttpStatusCode.BadRequest, exception.Message),
            UnauthorizedAccessException => (HttpStatusCode.Unauthorized, "Unauthorized."),
            KeyNotFoundException       => (HttpStatusCode.NotFound, "Resource not found."),
            InvalidOperationException  => (HttpStatusCode.Conflict, exception.Message),
            _                          => (HttpStatusCode.InternalServerError, "An unexpected error occurred. Please try again later.")
        };

        context.Response.StatusCode = (int)statusCode;
        context.Response.ContentType = "application/json";

        var response = new
        {
            message,
            traceId = context.TraceIdentifier  // utile per correlare con i log
        };

        await context.Response.WriteAsync(
            JsonSerializer.Serialize(response, new JsonSerializerOptions
            {
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            }),
            cancellationToken);

        return true;
    }
}