# BINGODEE

BINGODEE is a real-time Bingo game-show platform for event organizers and
players. The frontend uses Next.js and TypeScript; the backend uses JavaScript
ES modules, Express, Prisma, and MySQL.

## Features

- Thai-default/English Admin and player screens, plus dark/light themes.
- Organizer authentication, scoped event management, and game configuration.
- Configurable rounds, built-in/custom winning patterns, QR entry, and a
  500-player cap.
- Server-generated cards, persisted draws and marks, winner verification,
  manual or automatic draws, and round recovery.
- Socket.IO player/projector synchronization, projector mode, winner screens,
  CSV export, and print-to-PDF results.

## Requirements

- Node.js 20.9 through 24.x
- npm
- MySQL 8.0 or newer

## Local setup

1. Copy the backend environment template and configure the database and secrets:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
2. Install backend dependencies and create the database schema:

   ```powershell
   cd backend
   npm install
   npm run db:deploy
   npm run seed
   npm run dev
   ```

3. Copy the frontend environment template:

   ```powershell
   Copy-Item frontend\.env.local.example frontend\.env.local
   ```
4. Install frontend dependencies and start Next.js:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The backend listens on `http://localhost:3001` and the frontend on
`http://localhost:3000`. The seed command creates the first administrator
using `BOOTSTRAP_ADMIN_*` values; configure these only in local environment
files or deployment secrets.

Run checks from each app directory:

```powershell
cd backend
npm test
cd ..\frontend
npm run lint
npm run build
```

The repository does not claim support for 500 concurrent connections until a
load test is run on the target deployment topology. See
[PROJECT_STATUS.md](./PROJECT_STATUS.md) for verified results and open
production checks.

For Plesk deployment, use the [backend deployment guide](./backend/DEPLOY_PLESK.md).

### Plesk database setup

Choose one of these options for an empty MySQL database:

1. **Recommended — Prisma migration:** set `DATABASE_URL` in the backend
   environment and run `npm run db:deploy` from `backend/`. This applies the
   checked-in migrations and records their history.
2. **phpMyAdmin import:** in Plesk, open phpMyAdmin and select the target
   database, then import exactly one of
   [`database/mysql-schema.sql`](./database/mysql-schema.sql) (current schema
   snapshot) or [`database/migrations.sql`](./database/migrations.sql)
   (all migrations in order). Both create the current application schema;
   import only once into an empty database. If you import either file manually
   and will later use Prisma migrations, configure `DATABASE_URL` for that same
   database and baseline the migrations once:

   ```powershell
   cd backend
   npx prisma migrate resolve --applied 20261224170000_foundation
   npx prisma migrate resolve --applied 20261224190000_game_platform
   npx prisma migrate resolve --applied 20261225200000_multiple_patterns_per_round
   ```

   After baselining, use `npm run db:deploy` for subsequent schema changes.

## Project structure

```text
backend/     Express + Socket.IO API, Prisma schema, migrations, and tests (JavaScript)
database/    phpMyAdmin-ready MySQL schema and ER diagram
docs/        System architecture and API documentation
frontend/    Next.js Admin, player, join, and projector pages (TypeScript)
```

## Security notes

Never commit environment files. Access tokens are short-lived; refresh tokens
are stored as hashes in MySQL and delivered in HttpOnly cookies. Configure
HTTPS and production secrets before deployment. See
[REST API reference](./docs/api.md) and
[API security baseline](./docs/api-security.md) for SQL injection and API
protection details.
