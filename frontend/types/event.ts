export interface EventItem {
  id: number;
  title: string;
  category: string;
  description: string | null;
  venue: string;
  city: string;
  date: string;
  price: number;
  organizationName: string | null;
  organizationId: number | null;
  totalTickets: number;
  availableTickets: number;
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