# Deploy the backend to Plesk

This guide deploys the persistent REST and Socket.IO backend. It requires a
Plesk Node.js application that stays running and supports WebSocket proxying;
it is not a serverless deployment.

## Plesk requirements

- Plesk Node.js support enabled for the subscription.
- Node.js **20.9–24.x** available in Plesk, matching `package.json`.
- A MySQL database reachable from the Node.js application.
- A persistent Node.js application and reverse-proxy configuration with
  WebSocket upgrade support.

Verify the hosting plan's Node.js versions, process manager, port mapping, and
database network access before deployment.

## Deploy

1. Deploy the repository with `backend/` as the Plesk application root. Do not
   upload `node_modules` or the generated Prisma client: Prisma binaries are
   platform-specific and will be generated on the Linux host.
2. In Plesk Node.js settings, select a supported Node version and set the
   startup file to `src/server.js`.
3. Install dependencies from the application root. The `postinstall` script
   runs `prisma generate`; Prisma CLI is a production dependency so generation
   also works when Plesk omits dev dependencies.
4. Configure these environment variables in Plesk (do not upload `.env`):

   ```text
   NODE_ENV=production
   PORT=<port assigned by Plesk, if applicable>
   DATABASE_URL=mysql://poswitha_bingo:<url-encoded-database-password>@localhost:3306/poswitha_bingo
   FRONTEND_URL=https://bingodee.vercel.app
   JWT_ACCESS_SECRET=<unique random secret, at least 32 characters>
   COOKIE_SECURE=true
   REFRESH_TOKEN_DAYS=30
   ```

   `FRONTEND_URL` must exactly match the primary frontend origin and have no
   trailing slash. The configured frontend origin and `https://bingodee.vercel.app`
   are allowed for browser and Socket.IO connections. Use the database username,
   database name, and password shown in Plesk's **Databases** section; this is
   not the FTP/system user password. Percent-encode URL-reserved characters in
   the database password.
   Leave `PORT` to Plesk's assigned value; the application falls back to
   `3001` if Plesk does not provide one.
5. Create the MySQL database and restricted user in Plesk. Ensure the database
   accepts connections from the application host.
6. From the backend application root, apply migrations:

   ```sh
   npm run db:deploy
   ```

   This applies the foundation, gameplay, and multi-pattern round migrations.
   For a fresh database,
   use the migrations instead of importing SQL. If the full schema was
   imported manually through phpMyAdmin, baseline both migrations using the
   one-time commands in the root README.
7. To create or reset the bootstrap administrator, temporarily set
   `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, and
   `BOOTSTRAP_ADMIN_PASSWORD` in Plesk. Use the admin email to sign in and a
   new unique password of at least 12 characters, then run `npm run seed` from
   the backend application root. Seeding updates the matching account's name,
   password, role, and active status. Remove the bootstrap variables after the
   command completes.
8. Restart the app, review Plesk logs, and request `/health/ready`. It returns
   success only when MySQL is reachable. `/health` is a liveness endpoint and
   does not check the database.

## Operational notes

- Startup connects to MySQL before listening; invalid configuration or an
  unavailable database causes startup to fail and logs a structured error
  instead of leaving a misleading live process.
- Configure HTTPS and the reverse proxy in Plesk. The app uses Plesk's
  `PORT` environment value when supplied.
- Keep the Socket.IO process persistent and proxy WebSocket upgrade requests
  to the same application port as REST. Verify reconnection through the
  deployed reverse proxy; a successful `/health/ready` check alone does not
  prove WebSocket connectivity.
- Set the frontend's `NEXT_PUBLIC_API_URL` to the public API URL ending in
  `/api/v1`.
- Set the frontend's Socket.IO server URL to the public backend origin. Do not
  deploy Socket.IO through a serverless function.
- Configure monitoring, database backups, restore procedures, and a load
  test before claiming production readiness or 500-player capacity.
