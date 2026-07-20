# Support Ticket Management System

A full-stack support ticket application for tracking issues through a defined lifecycle—from creation and assignment through resolution and closure. The backend exposes a REST API with validated status transitions; the frontend provides list and detail views for agents to search, filter, update, assign, and comment on tickets.

## Core Features

### Backend (implemented)

- REST API under `/api` with JSON request/response bodies
- Ticket CRUD: list (search, status filter, pagination), get by ID, create, update (title, description, priority)
- Status changes via dedicated endpoint with enforced lifecycle rules (invalid transitions return HTTP 409)
- Ticket assignment to users (or unassign with `null`)
- Comments on tickets
- User listing for assignee selection and acting-user context
- Health check endpoint
- Input validation with Zod
- Layered architecture: routes → controllers → services → repositories → Prisma
- Automated tests (Vitest + Supertest) for tickets, status transitions, and transition rules

### Frontend (implemented)

- Ticket list page: debounced search, status filter, paginated table, loading/empty/error states
- Ticket detail page: view fields, edit title/description/priority, change status, assign/unassign, view and add comments
- Current-user selector (persisted in `localStorage`) to simulate who is performing actions
- Responsive layout with Ant Design
- 404 page for unknown routes

### Not implemented in the UI

- **Create ticket form** — route `/tickets/new` exists but renders a placeholder only. Tickets can be created via `POST /api/tickets` (API or tools such as curl/Postman).

## Technology Stack

| Layer | Technologies |
|-------|----------------|
| **Backend** | Node.js, Express 5, TypeScript, Prisma, SQLite, Zod |
| **Backend testing** | Vitest, Supertest |
| **Frontend** | React 19, Vite 6, TypeScript, Ant Design 5, React Router 7, Axios, React Hook Form, Zod |
| **Database** | SQLite (file-based, via Prisma) |

## Architecture Summary

```
┌─────────────────┐     HTTP (JSON)      ┌──────────────────────────────────────┐
│  React + Vite   │ ◄──────────────────► │  Express API (/api)                  │
│  (client/)      │   VITE_API_BASE_URL  │  routes → controllers → services     │
└─────────────────┘                      │           → repositories → Prisma    │
                                         └──────────────────┬───────────────────┘
                                                            │
                                                   ┌────────▼────────┐
                                                   │  SQLite (dev.db) │
                                                   └─────────────────┘
```

- **Monorepo layout**: `server/` (API) and `client/` (SPA) are separate packages with their own `package.json` files. There is no root workspace script.
- **Authentication**: Not implemented. The UI uses a seeded user dropdown (`currentUserId` in `localStorage`) so create/comment actions can send a `createdBy` user ID to the API.
- **CORS**: The API allows the origin configured in `CLIENT_URL` (default `http://localhost:5173`).
- **Status rules**: Centralized in `server/src/lib/statusTransitions.ts` and mirrored on the client for UI affordances only; the server is the source of truth.

## Prerequisites

- **Node.js** 18 or later (LTS recommended)
- **npm** (bundled with Node.js)

## Environment Setup

### 1. Clone and install dependencies

```powershell
# From repository root
cd server
npm install

cd ..\client
npm install
```

### 2. Configure environment variables

Copy the example env files:

```powershell
# From repository root
copy .env.example .env
copy client\.env.example client\.env
```

**Repository root `.env`** (loaded by server scripts via `dotenv -e ../.env`):

| Variable | Description | Example |
|----------|-------------|---------|
| `PORT` | API server port | `5000` |
| `DATABASE_URL` | SQLite path (relative to `server/prisma/schema.prisma`) | `file:./dev.db` |
| `CLIENT_URL` | Allowed CORS origin | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Optional; used if building client with root env | `http://localhost:5000/api` |

**`client/.env`**:

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Base URL for API requests | `http://localhost:5000/api` |

The SQLite database file is created at `server/prisma/dev.db` when migrations or `db:push` run.

## Database Migration

Run from `server/`:

```powershell
cd server
npm run db:generate   # Generate Prisma Client after schema changes
npm run db:migrate    # Apply migrations (development)
```

An initial migration is included at `server/prisma/migrations/20260720064444_init/`.

**Alternative (schema sync without migration history):**

```powershell
cd server
npm run db:push
```

**Reset database (drops data, reapplies migrations, runs seed):**

```powershell
cd server
npm run db:reset
```

## Database Seed

Populates users, sample tickets (one per status), and comments. Idempotent via upsert/find-first logic.

```powershell
cd server
npm run db:seed
```

**Seeded users:**

| Name | Email | Role |
|------|-------|------|
| Alice Agent | alice@example.com | agent |
| Bob Admin | bob@example.com | admin |
| Carol Customer | carol@example.com | customer |

## Development Commands

### Backend (`server/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with hot reload (`tsx watch`) |
| `npm run typecheck` | TypeScript check without emit |

Default URLs when running:

- API: `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

### Frontend (`client/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server (port **5173**) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

Open `http://localhost:5173` after both server and client are running.

## Test Commands

All test scripts run from `server/` and use a separate SQLite file (`server/prisma/test.db`), configured in `server/tests/setup.ts`.

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests once |
| `npm run test:status` | Run status transition integration tests only |
| `npm run test:watch` | Run tests in watch mode |

There are **no frontend test scripts** in `client/package.json`.

## Production Build Commands

### Backend

```powershell
cd server
npm run build    # Compile TypeScript to dist/
npm start        # Run node dist/index.js
```

Ensure `.env` is present and migrations are applied on the target environment before starting.

### Frontend

```powershell
cd client
npm run build    # Typecheck + Vite production bundle → client/dist/
npm run preview  # Serve the production build locally
```

Set `VITE_API_BASE_URL` in `client/.env` (or build-time env) to the deployed API URL before `npm run build`.

## API Summary

Base path: `/api`. Success responses use `{ data: ... }` unless noted. Errors use `{ error, code, details? }`.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check → `{ data: { status: "ok" } }` |
| `GET` | `/users` | List all users |
| `GET` | `/tickets` | List tickets. Query: `search?`, `status?`, `page` (default 1), `limit` (default 20, max 100). Returns `{ data: TicketSummary[], meta: { page, limit, total } }` |
| `POST` | `/tickets` | Create ticket. Body: `title`, `description`, `priority`, `createdBy`, `assignedTo?` (nullable). **201** |
| `GET` | `/tickets/:id` | Ticket detail with comments |
| `PATCH` | `/tickets/:id` | Update `title`, `description`, and/or `priority` (at least one required). Status cannot be changed here. |
| `PATCH` | `/tickets/:id/status` | Body: `{ status }`. Enforces transition rules. **409** if invalid. |
| `PATCH` | `/tickets/:id/assign` | Body: `{ assignedTo: number \| null }` |
| `POST` | `/tickets/:ticketId/comments` | Body: `message`, `createdBy`. **201** |

**Enums**

- **priority**: `low`, `medium`, `high`, `critical`
- **status**: `open`, `in_progress`, `resolved`, `closed`, `cancelled`
- **user role**: `agent`, `admin`, `customer`

**Common error codes**

| HTTP | Code | When |
|------|------|------|
| 400 | `VALIDATION_ERROR` | Invalid body/query/params |
| 400 | `USER_NOT_FOUND` | Unknown `createdBy` or `assignedTo` |
| 404 | `TICKET_NOT_FOUND` | Missing ticket |
| 409 | `INVALID_STATUS_TRANSITION` | Disallowed status change |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

## Ticket Status Transitions

Terminal states (`closed`, `cancelled`) cannot transition to any other status. Same-status updates are rejected.

| From | Allowed to |
|------|------------|
| `open` | `in_progress`, `cancelled` |
| `in_progress` | `resolved`, `cancelled` |
| `resolved` | `closed` |
| `closed` | *(none)* |
| `cancelled` | *(none)* |

Invalid transitions return **409** with code `INVALID_STATUS_TRANSITION` and `details` entries for `currentStatus` and `requestedStatus`.

## Assumptions

- Single-tenant, local/demo deployment; no multi-organization support.
- No real authentication or authorization; any client that can reach the API may perform any action. The UI only simulates the current user for `createdBy` on comments and similar fields.
- SQLite is sufficient for development and assessment scope; not tuned for high concurrency.
- Ticket search uses Prisma `contains` on title/description (case sensitivity follows SQLite defaults).
- Default pagination is 20 items per page on both API and list UI.
- `createdBy` on ticket creation and comments must reference an existing user ID from the database.

## Known Limitations

- **Create ticket UI** is a placeholder; use the API to create tickets.
- **No login/session** — user identity is selected manually in the header.
- **No role-based permissions** — admin/agent/customer roles are stored but not enforced by API or UI.
- **No delete ticket/comment** endpoints.
- **No real-time updates** — pages refetch after mutations; no WebSockets.
- **Backend tests** cover tickets and status transitions only (no dedicated integration tests for assign, comments, or users).
- **No frontend tests** or CI configuration in this repository.
- **Search** is not explicitly case-insensitive.
- Server `npm run typecheck` may report a typing issue in `comment.controller.ts` related to `ticketId` route params vs `express.d.ts` (`IdParam` only).

## Repository Structure

```
support-ticket-system/
├── .env.example              # Server + shared env template
├── client/                   # React SPA
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── api/              # Axios client and API functions
│       ├── components/       # Layout, tickets, shared UI
│       ├── hooks/            # useCurrentUser, useDebouncedValue, useUsers
│       ├── lib/              # Formatting, forms, statusTransitions
│       ├── pages/            # List, detail, create (placeholder), 404
│       ├── routes/           # React Router config
│       └── types/            # Shared TypeScript types
├── server/                   # Express API
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── migrations/
│   ├── src/
│   │   ├── config/           # Environment validation
│   │   ├── controllers/
│   │   ├── lib/              # Prisma, errors, statusTransitions
│   │   ├── mappers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   └── validators/
│   └── tests/
│       ├── integration/
│       └── unit/
├── database/                 # Supplementary DB documentation
└── docs/                     # (optional) screenshots — see below
```

Planning and design notes (`requirements-analysis.md`, `api-contract.md`, `ui-flow.md`, etc.) live at the repository root for reference; they are not required to run the app.

## Screenshots

Add captures under `docs/screenshots/` when available.

| Screenshot | Path |
|------------|------|
| Ticket list with search and filters | `docs/screenshots/ticket-list.png` |
| Ticket detail — overview | `docs/screenshots/ticket-detail.png` |
| Ticket detail — edit and status actions | `docs/screenshots/ticket-detail-actions.png` |
| Ticket detail — comments | `docs/screenshots/ticket-comments.png` |
| Current user selector | `docs/screenshots/current-user-select.png` |

<!-- Replace placeholder paths with actual images after capturing the running app. -->
