# System architecture

## Runtime components

```mermaid
flowchart LR
    Player[Player mobile browser]
    Admin[Admin browser]
    Screen[Projector browser]
    Web[Next.js frontend]
    API[Express API - JavaScript ES modules]
    Socket[Socket.IO server]
    DB[(MySQL)]

    Player -->|HTTPS| Web
    Admin -->|HTTPS| Web
    Screen -->|HTTPS| Web
    Web -->|REST /api/v1| API
    Web -->|WSS| Socket
    Socket --> API
    API -->|Prisma ORM| DB
    Socket -->|persist critical game events| DB
```

## Responsibilities

- **Next.js frontend:** Admin Dashboard, player pages, and read-only projector
  display. TypeScript is used in the frontend.
- **Express API:** versioned REST endpoints, validation, authentication,
  authorization, business logic, structured errors, and rate limits. Backend
  source is JavaScript ES modules.
- **Socket.IO:** authenticated game rooms, event validation, synchronization,
  and recovery. The persistent server runs alongside the REST API.
- **MySQL / Prisma:** durable users, sessions, events, games, rounds, cards,
  draws, winners, and audit/event history.

Game-critical operations are server-authoritative. Persist each critical state
change before broadcasting it. The browser is never trusted to determine drawn
numbers, card contents, or winning results.

## Milestone 1 request flow

1. The browser sends REST requests to `/api/v1`.
2. Login issues a short-lived signed access token and an opaque refresh token
   in an HttpOnly cookie. Only a hash of the refresh token is persisted.
3. Protected routes resolve the user and active session, then enforce role and
   event ownership.
4. Event operations validate input before persistence and return a consistent
   `{ "data": ... }` response envelope.

## Deployment boundary

Deploy the frontend to Vercel and the persistent Node.js backend to a
WebSocket-capable host (the prompt names Atom Hosting/Plesk). Verify the
selected hosting plan's Node.js version, reverse-proxy, TLS, process
supervision, and WebSocket support before production deployment.
