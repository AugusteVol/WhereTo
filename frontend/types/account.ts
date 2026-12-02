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

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  account: Account;
}

export type AccountTickets = Ticket[];

export interface AccessTokenClaims {
  sub: string;
  unique_name?: string;
  role: AccountRole;
  exp: number;
}