# MySQL setup

`mysql-schema.sql` is the current full SQL schema generated from
`backend/prisma/schema.prisma`. `migrations.sql` contains the complete,
chronological SQL migration sequence from the Prisma migration history.
Both create the same current schema; choose **one** file only, and import it
only into an empty MySQL database.

In Plesk, create/select an empty database in phpMyAdmin, then use **Import**
to run the chosen file. The migration file is useful when you want to apply
the schema changes in their original order rather than import the current
schema snapshot.

For normal development and deployment, prefer the Prisma migrations:

```powershell
cd backend
npm run db:deploy
```

If either SQL file was imported manually, follow the one-time migration
baselining steps in the root README before running future Prisma migrations.
For an existing Milestone 1 database, do not import this full schema over
existing tables or replay `migrations.sql`; apply pending migrations with
`npm run db:deploy`.
Do not import either SQL file repeatedly; they create tables and indexes and
are intended for initial setup only.

The SQL creates the application schema only. Database/user creation, grants,
backups, remote access, and credentials remain Plesk administrator tasks.
