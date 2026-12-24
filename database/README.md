# MySQL setup

`mysql-schema.sql` is the full SQL schema generated directly from
`backend/prisma/schema.prisma`, including the event, game, round, pattern,
player, card, draw, mark, winner, settings, and audit tables. In Plesk,
create/select an empty MySQL database in phpMyAdmin, then use **Import** to
run the file.

For normal development and deployment, prefer the Prisma migrations:

```powershell
cd backend
npm run db:deploy
```

If the SQL file was imported manually, follow the one-time migration
baselining steps in the root README before running future Prisma migrations.
For an existing Milestone 1 database, do not import this full schema over
existing tables; apply the checked-in additive migrations with `npm run
db:deploy`.
Do not import the SQL file repeatedly; it creates tables and indexes and is
intended for the initial empty database only.

The SQL creates the application schema only. Database/user creation, grants,
backups, remote access, and credentials remain Plesk administrator tasks.
