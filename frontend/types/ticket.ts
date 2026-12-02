import type { PageQuery, PagedResult } from "./paged";

export interface Ticket {
  id: number;
  eventId: number;
  eventTitle: string;
  category: string;
  venue: string;
  city: string;
  date: string;
  price: number;
  purchasedAt: string;
}

export interface TicketRequest {
  eventId: number;
  accountId: number;
  price: number;
  purchasedAt: string;
}

export interface TicketOwner {
  accountId: number;
  name: string;
  email: string;
}

export type PagedTickets = PagedResult<Ticket>;

export interface TicketQuery extends PageQuery {
  page?: number;
  pageSize?: number;
}