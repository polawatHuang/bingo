# API security baseline

The REST API uses defense in depth for the current authentication and event
management scope.

- **SQL injection:** event, game, player-search, and gameplay queries use
  Prisma's structured query methods (`findFirst`, `findMany`, `create`,
  `update`, `delete`, and transactions).
  Do not construct SQL by concatenating user input or add raw SQL without
  parameter binding and a security review.
- **Validation:** Zod validates and strips no unexpected fields; object
  schemas are strict. Pagination is bounded, URL fields allow only HTTP(S),
  and the JSON request body is capped at 32 KiB.
- **Authentication:** passwords use bcrypt; short-lived JWTs are checked
  against active MySQL sessions on every protected request. Refresh tokens are
  opaque, HttpOnly, SameSite=Strict cookies; only hashes are stored, and
  refresh rotates atomically.
- **Authorization:** event/game reads and mutations are scoped to the
  organizer. Super Admin access is explicit. User-supplied organizer IDs are
  rejected. Player endpoints verify the bearer session against the requested
  player and game; projector sockets are read-only.
- **Browser/API controls:** Helmet security headers, an exact CORS allowlist,
  strict Origin checks on cookie-authenticated and public player-join
  operations, and global, game, and authentication rate limits are enabled.
- **Errors:** validation, authorization, conflicts, malformed JSON, and
  throttling have explicit API responses. Unexpected errors are logged as
  structured JSON and do not expose stack traces to clients.

Before production, use HTTPS, set a unique 32+ character JWT access secret,
set `COOKIE_SECURE=true`, restrict the database account to the application
schema, configure trusted proxy handling for the selected host, and validate
the deployed CORS origin. Keep dependencies patched and run `npm audit` during
release review.
