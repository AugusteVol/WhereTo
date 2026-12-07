namespace WhereTo.Api.Dtos;

/// <summary>Renginys sąrašui.</summary>
public class EventResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Venue { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public decimal Price { get; set; }
    public string? OrganizationName { get; set; }
    public int? OrganizationId { get; set; }
    public int TotalTickets { get; set; }
    public int AvailableTickets { get; set; }
}
