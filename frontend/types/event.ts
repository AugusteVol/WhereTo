export interface EventItem {
  id: number;
  title: string;
  category: string;
  venue: string;
  city: string;
  date: string;
  price: number;
}

export interface EventRequest {
  organizationId?: number | null;
  title: string;
  category: string;
  description?: string | null;
  venue: string;
  city: string;
  date: string;
  price: number;
  totalTickets: number;
  availableTickets: number;
}

export interface EventAvailability {
  eventId: number;
  totalTickets: number;
  availableTickets: number;
  soldTickets: number;
}

export type EventCities = string[];