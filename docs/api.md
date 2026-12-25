# REST API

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

## Games and rounds

These routes require an organizer or Super Admin bearer token. Organizers can
only access games under their own events.

- `GET /admin/overview`
- `GET /events/:eventId/games`
- `POST /events/:eventId/games`
- `GET /games/:gameId`
- `PUT /games/:gameId`
- `POST /games/:gameId/publish`
- `POST /games/:gameId/close-registration`
- `POST /games/:gameId/regenerate-token` — draft games only.
- `GET /games/:gameId/rounds`
- `POST /games/:gameId/rounds` — add a round while the game is a draft
  (maximum 10).
- `PUT /rounds/:roundId/patterns`
- `POST /rounds/:roundId/{start,pause,resume,draw,end}`
- `POST /rounds/:roundId/reset` — requires `{ "confirm": true }`.

Game create/update accepts `name`, `maxPlayers` (1–500), `totalRounds` (1–10),
`gridSize` (3, 4, or 5), `numberMin`, `numberMax`, `freeCenter`,
`allowMultipleWinners`, `allowMultiplePatterns`, `cardMode`,
`drawingMode`, `drawIntervalSeconds`, `soundEnabled`, `animationMode`, and
`theme`. The server supplies configurable platform defaults when optional
create fields are omitted. Game configuration and assigned patterns lock once
the game is published. Every round can have multiple winning patterns;
`allowMultiplePatterns` remains accepted for API compatibility.

## Patterns and players

Admin routes:

- `GET /games/:gameId/patterns` — system patterns and game-specific custom
  patterns.
- `POST /games/:gameId/patterns` — `{ "name": "...", "description": null,
  "cells": [0, 1, 2] }`.
- `POST /games/:gameId/patterns/validate` — validates selected cell indexes.
- `PUT /patterns/:patternId` and `DELETE /patterns/:patternId` — unused
  custom patterns only.
- `GET /games/:gameId/players?search=...`
- `DELETE /players/:playerId` — only while registration is open.
- `GET /games/:gameId/winners`
- `GET /games/:gameId/export` — winner CSV.

## Public join, player session, and display

- `GET /join/:token` and `GET /join/:token/status` provide public game details
  and seat availability.
- `POST /join/:token` requires the configured frontend Origin and
  `{ "displayName": "..." }`. It returns assigned card data and a one-time
  player bearer token. The client should keep that token in session storage;
  only its hash is stored by the server.
- `GET /player/session` and `GET /players/:playerId/card` require the player
  bearer token in `Authorization`.
- `POST /players/:playerId/claim-bingo` requires the player bearer token and
  `{ "roundId": "..." }`; the server validates the claim against persisted
  cards and draws.
- `GET /games/:gameId/state` and `GET /games/:gameId/results` are public read
  endpoints for published games.

## Super Admin

- `GET /admin/settings` and `PUT /admin/settings` manage game defaults.
- `GET /admin/organizers`, `POST /admin/organizers`, and
  `PUT /admin/organizers/:userId/status` manage organizer accounts.

## Socket.IO

Connect to the persistent backend origin with handshake auth containing
`gameId`, a `role` (`admin`, `player`, or `display`), and the relevant
`accessToken` or `playerToken`. The server validates the frontend Origin,
game scope, and role, then joins game/event rooms and sends the current
`game:state`.

Clients can use `game:join`, `game:leave`, and `game:claim-bingo`; admin
commands are `admin:start-game`, `admin:pause-game`, `admin:resume-game`,
`admin:draw-number`, and `admin:end-round`. Commands accept a `roundId` and
support acknowledgement callbacks. Server broadcasts include `game:state`,
`game:reconnected`, `round:started`, `round:paused`, `round:resumed`,
`round:ended`, `number:drawn`, `player:joined`, `player:count-updated`, and
`winner:revealed`. State-changing commands persist before broadcasting.
