# Project status

Updated: 2026-12-24

## Implemented

- Milestones 1–6: Admin authentication and event CRUD; game configuration,
  rounds, pattern editing, QR registration, player cards, authoritative draws,
  winner verification, Socket.IO synchronization/reconnect, and projector/
  winner screens.
- Thai-default/English interface and persistent dark/light themes.
- JavaScript ES module backend with Prisma/MySQL, strict request schemas,
  organizer/player authorization, Origin/CORS controls, rate limits, and
  parameterized Prisma queries.
- Full Prisma schema, checked-in migrations, phpMyAdmin-ready full SQL export,
  API/security/deployment documentation, and local environment templates.

## Verification

- Backend tests: 23 passed, covering API authorization/validation, SQL-looking
  input handling, Bingo card/pattern rules, default round creation, and
  disconnected-player card marking.
- Frontend ESLint and TypeScript checks passed; the production build passed.
  ESLint reports three `<img>` optimization warnings and no errors.
- Both local MySQL migrations are applied; Prisma reports the database schema
  is up to date.
- The live API/socket smoke test passed: publish a game, join/remove players,
  revoke a connected player's socket, verify unique card numbering and public
  player counts, reject out-of-order rounds, draw all numbers in three rounds,
  verify full-house winners, and complete the game. Smoke-test records were
  removed afterward.
- Browser checks confirmed the invalid join and display routes show localized
  not-found states without starting a socket connection for the invalid game.
- `npm audit` could not complete because the npm registry connection failed
  during TLS negotiation.
- Database backups, Plesk deployment, production monitoring, and restore
  procedures have not been exercised.

## Remaining production acceptance

- Run and tune a 500-player load test, including 500 WebSocket connections and
  broadcast delivery. Do not claim the target capacity before it passes.
- Deploy the persistent REST/Socket.IO backend and frontend to the target
  Plesk/Vercel accounts, then verify HTTPS, WebSocket proxying, database access,
  monitoring, and recovery on those hosts.
- Verify backups and restore procedures against the production database.

See [masterprompt.md](./masterprompt.md) for the full acceptance checklist.
