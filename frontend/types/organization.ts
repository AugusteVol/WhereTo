import type { EventItem } from "./event";

export interface Organization {
  id: number;
  name: string;
  description: string | null;
  email: string | null;
  website: string | null;
  isApproved: boolean;
  createdAt: string | null;
}

export interface OrganizationRequest {
  name: string;
  description?: string | null;
  email?: string | null;
  website?: string | null;
  isApproved: boolean;
}

export type OrganizationEvents = EventItem[];