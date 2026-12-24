export type UserRole = 'SUPER_ADMIN' | 'ORGANIZER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type EventStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface BingoEvent {
  id: string;
  organizerId: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  eventDate: string | null;
  location: string | null;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventInput {
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  eventDate: string | null;
  location: string | null;
  status: EventStatus;
}

interface ApiResponse<T> {
  data: T;
}

interface AuthPayload {
  accessToken: string;
  sessionId: string;
  user: User;
}

interface ApiErrorBody {
  error?: { message?: string };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;
let accessToken: string | null = null;

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  if (!API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured.');
  }

  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (response.status === 401 && retry && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshed = await request<ApiResponse<AuthPayload>>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ sessionId: window.sessionStorage.getItem('sessionId') }),
    }, false);
    accessToken = refreshed.data.accessToken;
    return request<T>(path, options, false);
  }

  if (!response.ok) {
    const result = await response.json().catch(() => null) as ApiErrorBody | null;
    throw new Error(result?.error?.message ?? `Request failed (${response.status}).`);
  }

  if (response.status === 204) return null as T;
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<User> {
  const result = await request<ApiResponse<AuthPayload>>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, false);
  accessToken = result.data.accessToken;
  window.sessionStorage.setItem('sessionId', result.data.sessionId);
  return result.data.user;
}

export async function restoreSession(): Promise<User | null> {
  const sessionId = window.sessionStorage.getItem('sessionId');
  if (!sessionId) return null;
  const result = await request<ApiResponse<AuthPayload>>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  }, false);
  accessToken = result.data.accessToken;
  window.sessionStorage.setItem('sessionId', result.data.sessionId);
  return result.data.user;
}

export async function logout(): Promise<void> {
  try {
    await request<void>('/auth/logout', { method: 'POST' });
  } finally {
    accessToken = null;
    window.sessionStorage.removeItem('sessionId');
  }
}

export async function getCurrentUser(): Promise<User> {
  const result = await request<ApiResponse<User>>('/auth/me');
  return result.data;
}

export async function listEvents(): Promise<ApiResponse<BingoEvent[]>> {
  return request<ApiResponse<BingoEvent[]>>('/events?page=1&pageSize=100');
}

export async function saveEvent(eventId: string | undefined, event: EventInput): Promise<ApiResponse<BingoEvent>> {
  return request<ApiResponse<BingoEvent>>(eventId ? `/events/${encodeURIComponent(eventId)}` : '/events', {
    method: eventId ? 'PUT' : 'POST',
    body: JSON.stringify(event),
  });
}

export async function deleteEvent(eventId: string): Promise<void> {
  return request<void>(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' });
}
