namespace WhereTo.Api.Dtos;

/// <summary>Prieigos tokenas ir paskyros informacija; refresh tokenas grąžinamas HttpOnly slapuke.</summary>
public sealed class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public AccountResponse Account { get; set; } = new();
}
