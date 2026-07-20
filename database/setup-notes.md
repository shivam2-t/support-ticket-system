# Database Setup Notes

SQLite database for the Support Ticket Management System, managed by Prisma from `server/`.

## Prerequisites

1. Copy environment file at the repository root (if not already done):

   ```powershell
   copy .env.example .env
   ```

2. Ensure `DATABASE_URL` in the repository root `.env` points at the SQLite file (path is relative to `server/prisma/schema.prisma`):

   ```
   DATABASE_URL="file:./dev.db"
   ```

   Prisma CLI scripts in `server/package.json` load this file via `dotenv -e ../.env`.

3. Install server dependencies:

   ```powershell
   cd server
   npm install
   ```

## Migration Commands

Run from `server/`:

### Create / apply migrations (development)

```powershell
cd server
npm run db:migrate
```

On first run, when prompted for a migration name, enter:

```
init
```

Non-interactive equivalent:

```powershell
cd server
npx prisma migrate dev --name init
```

### Generate Prisma Client (after schema changes)

```powershell
cd server
npm run db:generate
```

### Apply migrations without prompts (CI / deploy style)

```powershell
cd server
npx prisma migrate deploy
```

## Seed Commands

Seed is configured in `server/package.json` via the `prisma.seed` entry.

### Run seed

```powershell
cd server
npm run db:seed
```

Equivalent:

```powershell
cd server
npx prisma db seed
```

### Seed data inserted

| Entity | Count | Notes |
|--------|-------|-------|
| Users | 3 | agent, admin, customer |
| Tickets | 5 | one per `TicketStatus` |
| Comments | 3 | 2 on "Login issue", 1 on "Billing question" |

Seed is **idempotent**: users upsert by email; tickets update by title; comments skip duplicates by ticket + message.

## Reset Commands

### Full reset (drop DB, re-run migrations, re-seed)

```powershell
cd server
npm run db:reset
```

Equivalent:

```powershell
cd server
npx prisma migrate reset --force
```

`--force` skips the interactive confirmation (use only in local development).

### Manual reset (delete SQLite file only)

```powershell
Remove-Item -Force server\prisma\dev.db -ErrorAction SilentlyContinue
Remove-Item -Force server\prisma\dev.db-journal -ErrorAction SilentlyContinue
cd server
npx prisma migrate dev --name init
npm run db:seed
```

## Verify

```powershell
cd server
npx prisma studio
```

Or query via the API once endpoints exist.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `DATABASE_URL` not set | Create `.env` from `.env.example` at repo root |
| Migration drift | `npm run db:reset` in development |
| Prisma Client out of date | `npm run db:generate` |
| Seed user not found | Run migration before seed |
