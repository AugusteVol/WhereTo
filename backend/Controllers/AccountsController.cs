using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using WhereTo.Api.Data;
using WhereTo.Api.Dtos;
using WhereTo.Api.Models;
using WhereTo.Api.Security;

namespace WhereTo.Api.Controllers;

[ApiController]
[Route("api/accounts")]
[Produces("application/json")]
[Authorize]
public class AccountsController(AppDbContext db, JwtTokenService tokens, IWebHostEnvironment environment) : ControllerBase
{
    private const string RefreshCookie = "whereto_refresh";
    private const string RequestHeader = "X-WhereTo-Request";

    /// <summary>Autentifikuoja paskyrą ir nustato HttpOnly refresh slapuką.</summary>
    /// <remarks>Reikalinga antraštė X-WhereTo-Request: 1.</remarks>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
    {
        if (!HasRequestHeader()) return InvalidRequestHeader();

        var account = await db.Accounts
            .SingleOrDefaultAsync(a => a.Email == request.Email.Trim(), ct);

        if (account is null || !PasswordService.Verify(request.Password, account.PasswordHash))
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid email or password."
            });
        }

        var (response, refreshToken, refreshExpiresAt) = CreateAuthResponse(account);
        await db.SaveChangesAsync(ct);
        SetRefreshCookie(refreshToken, refreshExpiresAt);
        Response.Headers.CacheControl = "no-store";
        return Ok(response);
    }

    /// <summary>Atnaujina prieigos tokeną ir rotuoja HttpOnly refresh slapuką.</summary>
    /// <remarks>Reikalinga antraštė X-WhereTo-Request: 1.</remarks>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<AuthResponse>> Refresh(CancellationToken ct)
    {
        if (!HasRequestHeader()) return InvalidRequestHeader();

        if (!Request.Cookies.TryGetValue(RefreshCookie, out var refreshToken))
            return InvalidRefreshToken();

        var tokenHash = JwtTokenService.HashRefreshToken(refreshToken);
        var storedToken = await db.RefreshTokens
            .AsNoTracking()
            .Include(token => token.Account)
            .SingleOrDefaultAsync(token => token.TokenHash == tokenHash, ct);

        if (storedToken is null) return InvalidRefreshToken();

        var now = DateTime.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var revoked = await db.RefreshTokens
            .Where(token => token.Id == storedToken.Id && token.RevokedAt == null && token.ExpiresAt > now)
            .ExecuteUpdateAsync(update => update.SetProperty(token => token.RevokedAt, now), ct);
        if (revoked == 0) return InvalidRefreshToken();

        var (response, nextRefreshToken, refreshExpiresAt) = CreateAuthResponse(storedToken.Account);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        SetRefreshCookie(nextRefreshToken, refreshExpiresAt);
        Response.Headers.CacheControl = "no-store";
        return Ok(response);
    }

    /// <summary>Atšaukia refresh slapuko tokeną ir užbaigia sesiją.</summary>
    /// <remarks>Reikalinga antraštė X-WhereTo-Request: 1.</remarks>
    [HttpPost("logout")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        if (!HasRequestHeader()) return InvalidRequestHeader();

        if (Request.Cookies.TryGetValue(RefreshCookie, out var refreshToken))
        {
            var tokenHash = JwtTokenService.HashRefreshToken(refreshToken);
            var now = DateTime.UtcNow;
            await db.RefreshTokens
                .Where(token => token.TokenHash == tokenHash && token.RevokedAt == null)
                .ExecuteUpdateAsync(update => update.SetProperty(token => token.RevokedAt, now), ct);
        }

        Response.Cookies.Delete(RefreshCookie, CookieOptions());
        Response.Headers.CacheControl = "no-store";
        return NoContent();
    }

    /// <summary>Grąžina vieną paskyrą pagal ID.</summary>
    [HttpGet("{accountId:int}")]
    [ProducesResponseType(typeof(AccountResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AccountResponse>> GetById(int accountId, CancellationToken ct)
    {
        var account = await db.Accounts
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == accountId, ct);

        return account is null ? NotFoundResult() : Ok(ToResponse(account));
    }

    /// <summary>Sukuria naują paskyrą.</summary>
    [HttpPost]
    [AllowAnonymous]
    [ProducesResponseType(typeof(AccountResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AccountResponse>> Create(AccountRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim();
        if (await db.Accounts.AnyAsync(a => a.Email == email, ct))
        {
            return Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "An account with this email already exists."
            });
        }

        var account = new Account
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = PasswordService.Hash(request.Password),
            Role = "User"
        };

        db.Accounts.Add(account);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetById), new { accountId = account.Id }, ToResponse(account));
    }

    /// <summary>Grąžina prisijungusios paskyros bilietus puslapiais (pageSize 1–10).</summary>
    [HttpGet("me/tickets")]
    [ProducesResponseType(typeof(PagedTicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<PagedTicketResponse>> GetMyTickets(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken ct = default)
    {
        if (page < 1 || pageSize < 1 || pageSize > 10)
        {
            ModelState.AddModelError(nameof(page), "Page must be at least 1 and pageSize must be between 1 and 10.");
            return ValidationProblem(ModelState);
        }

        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var accountId))
        {
            return Unauthorized();
        }

        var query = TicketsQuery(accountId).OrderBy(t => t.Id);
        var totalCount = await query.CountAsync(ct);
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return Ok(new PagedTicketResponse
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount,
            TotalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    /// <summary>Grąžina paskyrai priklausančius bilietus. Leidžiama tik savininkui arba administratoriui.</summary>
    [HttpGet("{accountId:int}/tickets")]
    [ProducesResponseType(typeof(IEnumerable<TicketResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IEnumerable<TicketResponse>>> GetTickets(int accountId, CancellationToken ct)
    {
        if (!User.IsInRole("Admin") && !IsCurrentAccount(accountId))
        {
            return Forbid();
        }

        if (!await db.Accounts.AnyAsync(a => a.Id == accountId, ct))
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Account not found."
            });
        }

        return Ok(await TicketsQuery(accountId).ToListAsync(ct));
    }

    private bool IsCurrentAccount(int accountId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var currentId) && currentId == accountId;

    private IQueryable<TicketResponse> TicketsQuery(int accountId) =>
        db.Tickets
            .AsNoTracking()
            .Where(t => t.AccountId == accountId)
            .Select(t => new TicketResponse
            {
                Id = t.Id,
                EventId = t.EventId,
                EventTitle = t.Event.Title,
                Category = t.Event.Category,
                Venue = t.Event.Venue,
                City = t.Event.City,
                Date = t.Event.EventDate,
                Price = t.Price,
                PurchasedAt = t.PurchasedAt
            });

    private static AccountResponse ToResponse(Account account) => new()
    {
        Id = account.Id,
        Name = account.Name,
        Email = account.Email
    };

    private NotFoundObjectResult NotFoundResult() =>
        NotFound(new ProblemDetails
        {
            Status = StatusCodes.Status404NotFound,
            Title = "Account not found."
        });

    private (AuthResponse Response, string RefreshToken, DateTime RefreshExpiresAt) CreateAuthResponse(Account account)
    {
        var accessToken = tokens.CreateAccessToken(account);
        var refreshToken = tokens.CreateRefreshToken();

        db.RefreshTokens.Add(new RefreshToken
        {
            AccountId = account.Id,
            TokenHash = refreshToken.Hash,
            ExpiresAt = refreshToken.ExpiresAt,
            CreatedAt = DateTime.UtcNow
        });

        return (new AuthResponse
        {
            Token = accessToken.Token,
            ExpiresAt = accessToken.ExpiresAt,
            Account = ToResponse(account)
        }, refreshToken.Token, refreshToken.ExpiresAt);
    }

    private bool HasRequestHeader() => Request.Headers[RequestHeader] == "1";

    private ObjectResult InvalidRequestHeader() => StatusCode(StatusCodes.Status403Forbidden, new ProblemDetails
    {
        Status = StatusCodes.Status403Forbidden,
        Title = "Missing or invalid request header."
    });

    private UnauthorizedObjectResult InvalidRefreshToken() => Unauthorized(new ProblemDetails
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "Invalid or expired refresh token."
    });

    private CookieOptions CookieOptions() => new()
    {
        HttpOnly = true,
        Secure = !environment.IsDevelopment() || Request.IsHttps,
        SameSite = SameSiteMode.Strict,
        Path = "/api/accounts"
    };

    private void SetRefreshCookie(string token, DateTime expiresAt)
    {
        var options = CookieOptions();
        options.Expires = new DateTimeOffset(expiresAt);
        Response.Cookies.Append(RefreshCookie, token, options);
    }
}