# Design Notes — Support Ticket Management System

> High-level application design. Authoritative API detail: `api-contract.md`. Data shapes: `data-model.md`.

---

## 1. Design Ambiguities and Resolved Decisions

The following items were ambiguous in the approved requirements. Each decision is locked for Core implementation.

| # | Ambiguity | Decision | Rationale |
|---|-----------|----------|-----------|
| D-01 | Primary key type (UUID vs integer) | **Integer auto-increment** (`Int @id @default(autoincrement())`) | Simpler SQLite/Prisma setup; sufficient for assessment scale |
| D-02 | Invalid `assignedTo` / `createdBy` user ID — `400` or `404`? | **`400`** with field-level detail (`USER_NOT_FOUND`) | Input validation failure; user ID is request payload, not route resource |
| D-03 | Ticket not found — route `:id` invalid vs missing | **`404`** for missing ticket; **`400`** for non-integer `:id` | Distinguish malformed params from absent resources |
| D-04 | List/detail response — IDs only or embedded user names? | **Embed minimal user objects** (`{ id, name }`) for `createdBy`, `assignedTo`, comment authors | Avoids N+1 client fetches; UI shows names without extra round-trips |
| D-05 | `PATCH /api/tickets/:id` — partial fields | **At least one** of `title`, `description`, `priority` required | Prevents no-op PATCH; empty body → `400` |
| D-06 | Date serialization | **ISO 8601 UTC strings** in JSON (`2026-07-20T06:30:00.000Z`) | Standard REST convention |
| D-07 | Transition module location | **`lib/statusTransitions.ts`** (pure functions) + **`ticketService.changeStatus()`** (orchestration) | Pure logic testable in unit tests; service owns workflow |
| D-08 | Invalid transition error distinguishable? | **`400`** with `code: "INVALID_STATUS_TRANSITION"` in body | Frontend can show specific message; consistent with other business errors |
| D-09 | Search on empty string | **Ignored** — treated as no search filter | Per requirements edge case EC-07 |
| D-10 | Terminal ticket field edits | **Allowed** for title, description, priority and reassignment | Per assumption A-06 in `spec.md` |
| D-11 | Health endpoint | **`GET /api/health`** included | Supports dev/ops smoke check (M1 scaffolding) |
| D-12 | API response envelope | **`{ data: T }`** for success; **`{ error, code?, details? }`** for errors | Consistent wrapping across all endpoints |

---

## 2. System Context

```
┌─────────────────┐         REST/JSON          ┌──────────────────────────────┐
│  React Client   │ ◄────────────────────────► │  Express API (port 5000)     │
│  Vite + Ant D   │    VITE_API_BASE_URL       │  /api/*                      │
└─────────────────┘                            │                              │
                                               │  Routes → Controllers        │
                                               │         → Services           │
                                               │         → Repositories       │
                                               │         → Prisma Client      │
                                               └──────────────┬───────────────┘
                                                              │
                                               ┌──────────────▼───────────────┐
                                               │  SQLite (dev.db)             │
                                               │  Users (seeded)              │
                                               │  Tickets, Comments (persist) │
                                               └──────────────────────────────┘
```

**Authentication:** None. The UI selects a "current user" from seeded records. The API trusts `createdBy` in request bodies.

---

## 3. Backend Architecture

### 3.1 Request Flow

```
HTTP Request
  → express.json()
  → cors()
  → router (route definition only)
  → validateMiddleware (Zod: params, query, body)
  → controller (extract validated data, call service, map to HTTP response)
  → service (business rules, AppError on failure)
  → repository (Prisma queries)
  → SQLite
```

Errors bubble to `errorMiddleware` → consistent JSON error response.

### 3.2 Directory Structure

```
server/src/
├── index.ts                    # App bootstrap, middleware, listen
├── app.ts                      # Express app (exported for Supertest)
├── routes/
│   ├── index.ts                # Mount /api routes
│   ├── health.routes.ts
│   ├── user.routes.ts
│   ├── ticket.routes.ts
│   └── comment.routes.ts       # Nested under /tickets/:ticketId/comments
├── controllers/
│   ├── health.controller.ts
│   ├── user.controller.ts
│   ├── ticket.controller.ts
│   └── comment.controller.ts
├── services/
│   ├── user.service.ts
│   ├── ticket.service.ts
│   └── comment.service.ts
├── repositories/
│   ├── user.repository.ts
│   ├── ticket.repository.ts
│   └── comment.repository.ts
├── validators/
│   ├── user.schemas.ts
│   ├── ticket.schemas.ts
│   └── comment.schemas.ts
├── middleware/
│   ├── validate.ts             # Zod parse wrapper
│   └── errorHandler.ts         # Centralized error response
├── lib/
│   ├── prisma.ts               # PrismaClient singleton
│   ├── errors.ts               # AppError, error codes
│   └── statusTransitions.ts    # canTransition(), ALLOWED map
└── types/
    └── index.ts                # Shared server types
```

### 3.3 Layer Responsibilities

| Layer | Does | Does not |
|-------|------|----------|
| **Route** | HTTP method + path + middleware chain | Business logic |
| **Controller** | Call service; map result to `{ data }` + status code | Prisma, transition rules |
| **Service** | Orchestrate repos; call `canTransition()`; throw `AppError` | Parse `req.body` |
| **Repository** | Prisma CRUD and queries | Validate transitions or HTTP |

### 3.4 Status Transition Design

**Single module:** `lib/statusTransitions.ts`

```typescript
export const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress', 'cancelled'],
  in_progress: ['resolved', 'cancelled'],
  resolved: ['closed'],
  closed: [],
  cancelled: [],
};

export function canTransition(from: TicketStatus, to: TicketStatus): boolean;
export function getValidNextStatuses(from: TicketStatus): TicketStatus[];
```

**Service flow (`ticketService.changeStatus`):**

1. Load ticket by ID → `404` if missing
2. If `!canTransition(current, requested)` → `400` `INVALID_STATUS_TRANSITION`
3. Repository update status + `updatedAt`
4. Return updated ticket

**General PATCH guard:** Zod `.strict()` on update schema rejects unknown keys including `status`.

---

## 4. Error Handling Design

### 4.1 AppError

```typescript
class AppError extends Error {
  statusCode: number;       // 400, 404, 500
  code?: string;            // machine-readable, e.g. INVALID_STATUS_TRANSITION
  details?: FieldError[];   // optional field-level errors
}
```

### 4.2 Error Response (all endpoints)

```json
{
  "error": "Human-readable message",
  "code": "ERROR_CODE",
  "details": [{ "field": "title", "message": "Title is required" }]
}
```

| Source | statusCode | code example |
|--------|------------|--------------|
| Zod validation | 400 | `VALIDATION_ERROR` |
| Unknown field on PATCH (incl. `status`) | 400 | `VALIDATION_ERROR` |
| Invalid status transition | 400 | `INVALID_STATUS_TRANSITION` |
| User ID not found in body | 400 | `USER_NOT_FOUND` |
| Ticket not found | 404 | `TICKET_NOT_FOUND` |
| Malformed `:id` param | 400 | `VALIDATION_ERROR` |
| Unexpected error | 500 | `INTERNAL_ERROR` (no stack in body) |

---

## 5. Validation Design (Zod)

- **Write operations:** body validated before controller
- **List endpoint:** query params validated (coerce `page`/`limit` to numbers)
- **Route params:** `:id` validated as positive integer
- **FK checks:** performed in service after schema pass (user/ticket existence)

Schemas use `.strict()` on PATCH bodies to reject `status` and other unknown fields.

---

## 6. Frontend Architecture

### 6.1 Communication

- `fetch` via typed API client (`client/src/api/`)
- Base URL from `import.meta.env.VITE_API_BASE_URL`
- All responses parsed as JSON; errors via `parseApiError()`

### 6.2 State Management

- Local component state + hooks (no Redux required for Core)
- `useCurrentUser()` — reads/writes `localStorage` key `currentUserId`
- Refetch ticket after status change failure to sync UI

### 6.3 Transition Map (UX only)

`client/src/lib/statusTransitions.ts` mirrors backend map for `StatusActions` component. **Not authoritative** — backend always validates.

---

## 7. Persistence Design

| Data | Source | Survives restart |
|------|--------|------------------|
| Users | Prisma seed | Yes (SQLite file) |
| Tickets | API + seed | Yes |
| Comments | API + seed | Yes |

- DB file: `server/prisma/dev.db` (gitignored)
- Migrations committed; seed script idempotent (upsert or delete-and-recreate for dev)

---

## 8. Security and Configuration

- Secrets only in local `.env` (gitignored)
- `.env.example` documents `PORT`, `DATABASE_URL`, `CLIENT_URL`, `VITE_API_BASE_URL`
- CORS allows `CLIENT_URL` only
- No auth headers required

---

## 9. Related Documents

| Document | Contents |
|----------|----------|
| `api-contract.md` | Full endpoint specifications |
| `data-model.md` | Prisma schema, enums, relations |
| `ui-flow.md` | Pages, navigation, component interactions |
| `test-strategy.md` | Vitest + Supertest plan |
| `tool-specific/cursor-workflow/spec.md` | Authoritative requirements |
