import type { Ticket } from "./ticket";

export type AccountRole = "User" | "Admin";

export interface Account {
  id: number;
  name: string;
  email: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  account: Account;
}

export type AccountTickets = Ticket[];

export interface AccessTokenClaims {
  sub: string;
  unique_name?: string;
  role?: AccountRole;
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: AccountRole;
  exp: number;
}