# REST API — Milestone 1

Base URL: `http://localhost:3001/api/v1`

Protected requests use `Authorization: Bearer <accessToken>`. Responses use a
`data` envelope except `204 No Content` responses. API errors use
`{ "error": { "code": "...", "message": "..." } }`.

## Authentication

### `POST /auth/login`

Requires the configured frontend `Origin`.

```json
{ "email": "admin@example.com", "password": "your-password" }
```

Returns an access token and user profile. The refresh token is set as an
HttpOnly, SameSite=Strict cookie; retain the returned `sessionId` in
`sessionStorage` to request refreshes.

### `POST /auth/refresh`

Requires the frontend `Origin`, the refresh cookie, and:

```json
{ "sessionId": "the-session-id-from-login" }
```

Rotates the refresh cookie and returns a new access token, session ID, and
profile.

### `POST /auth/logout`

Requires a bearer access token and the configured frontend `Origin`. Revokes
the active session and clears its refresh cookie. Returns `204`.

### `GET /auth/me`

Requires a bearer access token. Returns the current user profile.

## Events

All event routes require a bearer access token. Organizers can access only
their own events; Super Admins can access all events. List results are paged
with `page` (default `1`) and `pageSize` (default `20`, maximum `100`).

- `GET /events?page=1&pageSize=20`
- `POST /events`
- `GET /events/:eventId`
- `PUT /events/:eventId`
- `DELETE /events/:eventId` — returns `204`; returns `409` if the event is
  referenced by game history.

Create/update accepts a strict JSON object with these optional fields on
update:

```json
{
  "name": "Annual celebration",
  "description": "A night of Bingo",
  "logoUrl": "https://example.com/logo.png",
  "coverUrl": "https://example.com/cover.png",
  "eventDate": "2026-12-24T12:00:00.000Z",
  "location": "Bangkok",
  "status": "DRAFT"
}
```

`name` is required on create. Allowed statuses are `DRAFT`, `PUBLISHED`,
`REGISTRATION_OPEN`, `REGISTRATION_CLOSED`, `IN_PROGRESS`, `COMPLETED`, and
`CANCELLED`. Image URLs must use HTTP or HTTPS. Clients cannot set
`organizerId`; the API assigns it from the authenticated user.
