# Deploy the current backend to Plesk

This guide deploys the **Milestone 1 REST API**. The Bingo game engine and
Socket.IO functionality are later milestones and are not implemented yet.

## Plesk requirements

- Plesk Node.js support enabled for the subscription.
- Node.js **20.9–24.x** available in Plesk, matching `package.json`.
- A MySQL database reachable from the Node.js application.
- A persistent Node.js application and reverse-proxy configuration.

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
   DATABASE_URL=mysql://<restricted-user>:<url-encoded-password>@<mysql-host>:3306/<database>
   FRONTEND_URL=https://app.yourdomain.com
   JWT_ACCESS_SECRET=<unique random secret, at least 32 characters>
   COOKIE_SECURE=true
   REFRESH_TOKEN_DAYS=30
   ```

   `FRONTEND_URL` must exactly match the frontend origin and have no trailing
   slash. Percent-encode URL-reserved characters in the database password.
   Leave `PORT` to Plesk's assigned value; the application falls back to
   `3001` if Plesk does not provide one.
5. Create the MySQL database and restricted user in Plesk. Ensure the database
   accepts connections from the application host.
6. From the backend application root, apply migrations:

   ```sh
   npm run db:deploy
   ```

   If the schema was imported manually through phpMyAdmin, follow the
   one-time `prisma migrate resolve` baseline command in the root README.
7. Temporarily configure `BOOTSTRAP_ADMIN_NAME`,
   `BOOTSTRAP_ADMIN_EMAIL`, and `BOOTSTRAP_ADMIN_PASSWORD` in Plesk, then run
   `npm run seed` once. Use a unique password of at least 12 characters and
   remove these variables afterward.
8. Restart the app, review Plesk logs, and request `/health/ready`. It returns
   success only when MySQL is reachable. `/health` is a liveness endpoint and
   does not check the database.

## Operational notes

- Startup connects to MySQL before listening; invalid configuration or an
  unavailable database causes startup to fail and logs a structured error
  instead of leaving a misleading live process.
- Configure HTTPS and the reverse proxy in Plesk. The app uses Plesk's
  `PORT` environment value when supplied.
- Set the frontend's `NEXT_PUBLIC_API_URL` to the public API URL ending in
  `/api/v1`.
- WebSocket deployment is not ready yet because Socket.IO is not implemented
  in this milestone.
