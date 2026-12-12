using Microsoft.AspNetCore.Identity;

namespace EventsApp.Infrastructure.Identity;

public class CommonPasswordValidator<TUser> : IPasswordValidator<TUser>
    where TUser : class
{
    // Lista di password comuni da bloccare
    private static readonly HashSet<string> CommonPasswords = new(StringComparer.OrdinalIgnoreCase)
    {
        "password", "password1", "password12", "password123",
        "Password1!", "Password123!", "P@ssword1", "P@ssw0rd",
        "12345678", "123456789", "1234567890",
        "qwerty123", "Qwerty123!", "letmein1",
        "admin123", "Admin123!", "welcome1", "Welcome1!",
        "iloveyou1", "monkey123", "dragon123",
        "master123", "shadow123", "sunshine1",
        "princess1", "football1", "baseball1",
        "abc12345", "pass1234", "test1234"
    };

    public Task<IdentityResult> ValidateAsync(
        UserManager<TUser> manager,
        TUser user,
        string? password)
    {
        if (string.IsNullOrWhiteSpace(password))
            return Task.FromResult(IdentityResult.Success);

        var errors = new List<IdentityError>();

        // Blocca password comuni
        if (CommonPasswords.Contains(password))
        {
            errors.Add(new IdentityError
            {
                Code = "CommonPassword",
                Description = "This password is too common. Please choose a more unique password."
            });
        }

        // Blocca password che contengono solo ripetizioni (es. "Aaaaaaaa1!")
        if (HasExcessiveRepeatingChars(password))
        {
            errors.Add(new IdentityError
            {
                Code = "RepeatingCharacters",
                Description = "Password contains too many repeating characters."
            });
        }

        // Blocca sequenze ovvie (es. "Abcdefg1!")
        if (HasSequentialChars(password))
        {
            errors.Add(new IdentityError
            {
                Code = "SequentialCharacters",
                Description = "Password contains sequential characters (e.g. abc, 123). Please choose a stronger password."
            });
        }

        return Task.FromResult(
            errors.Count == 0
                ? IdentityResult.Success
                : IdentityResult.Failed(errors.ToArray())
        );
    }

    // Blocca se più del 50% dei caratteri sono uguali (es. "Aaaaaaaa1!")
    private static bool HasExcessiveRepeatingChars(string password)
    {
        var maxCount = password
            .GroupBy(char.ToLower)
            .Max(g => g.Count());

        return maxCount > password.Length / 2;
    }

    // Blocca sequenze di 4+ caratteri consecutivi (lettere o numeri)
    private static bool HasSequentialChars(string password)
    {
        const int sequenceLength = 4;

        for (int i = 0; i <= password.Length - sequenceLength; i++)
        {
            bool ascending = true;
            bool descending = true;

            for (int j = 1; j < sequenceLength; j++)
            {
                if (password[i + j] != password[i + j - 1] + 1) ascending = false;
                if (password[i + j] != password[i + j - 1] - 1) descending = false;

                if (!ascending && !descending) break;
            }

            if (ascending || descending) return true;
        }

        return false;
    }
}