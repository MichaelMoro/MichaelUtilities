namespace EventsApp.Infrastructure.Identity;

public interface IJwtService
{
    string GenerateToken(ApplicationUser user, IList<string> roles);
    string GenerateRefreshToken();

}