# Specification — Support Ticket Management System

> **Authoritative spec for Core implementation.** Supersedes ad-hoc prompts. Reference: `requirements-analysis.md`, `implementation-plan.md`.

---

## 1. Architecture

### 1.1 Backend Layers

```
HTTP Request
    → Controller   (parse request, call service, send response)
    → Service      (business rules, orchestration)
    → Repository   (Prisma queries only)
    → SQLite
```

| Layer | Responsibility | Must NOT |
|-------|----------------|----------|
| **Controller** | Route handlers, status codes, call services | Contain business logic or Prisma calls |
| **Service** | Validation of business rules, call repositories | Parse HTTP or know about Express `req`/`res` |
| **Repository** | CRUD and queries via Prisma | Enforce HTTP or transition rules |

### 1.2 Status Transition Authority

- Transition rules live in `server/src/lib/statusTransitions.ts`.
- `ticketService.changeStatus()` calls `canTransition()` before any write.
- `PATCH /api/tickets/:id` **must reject** a `status` field in the body with `400`.
- Invalid transitions return `400` whether the caller is the UI, curl, or tests.

```typescript
const ALLOWED: Record<Status, Status[]> = {
  open: ['in_progress', 'cancelled'],
  in_progress: ['resolved', 'cancelled'],
  resolved: ['closed'],
  closed: [],
  cancelled: [],
};
```

### 1.3 Frontend Structure

```
client/src/
├── api/           # Typed fetch wrappers
├── components/    # Reusable UI (forms, tables, status badges, error states)
├── pages/         # Route-level composition
├── hooks/         # useCurrentUser, useTickets, etc.
└── types/         # Mirror API types
```

- Pages compose reusable components; avoid duplicating form/table logic.
- Every data-fetching view implements **loading**, **empty**, and **error** states.
- Form inputs use accessible labels (`htmlFor` / Ant Design `Form.Item` with `label`).

---

## 2. API Contract

Base path: `/api`

### 2.1 Users

**`GET /api/users`** — List all seeded users.

Response `200`:
```json
{
  "data": [{ "id": 1, "name": "...", "email": "...", "role": "agent" }]
}
```

### 2.2 Tickets

**`GET /api/tickets`**

| Query | Type | Description |
|-------|------|-------------|
| `search` | string? | Case-insensitive match on `title` or `description` |
| `status` | Status? | Filter by single status |
| `page` | number? | Default `1` |
| `limit` | number? | Default `20`, max `100` |

Response `200`:
```json
{
  "data": [/* TicketSummary */],
  "meta": { "page": 1, "limit": 20, "total": 42 }
}
```

**`POST /api/tickets`** — Create ticket. Status defaults to `open`.

Request:
```json
{
  "title": "string",
  "description": "string",
  "priority": "low | medium | high | critical",
  "createdBy": "userId",
  "assignedTo": "userId | null"
}
```

Response `201`: created ticket.

**`GET /api/tickets/:id`** — Ticket detail with comments (ascending `createdAt`).

Response `200` | `404`

**`PATCH /api/tickets/:id`** — Update `title`, `description`, `priority` only.

- Rejects `status` in body → `400`
- Response `200` | `400` | `404`

**`PATCH /api/tickets/:id/status`** — Change status via transition rules.

Request: `{ "status": "in_progress" }`

Response `200` | `400` | `404`

**`PATCH /api/tickets/:id/assign`** — Reassign ticket.

Request: `{ "assignedTo": "userId | null" }`

Response `200` | `400` | `404`

**`POST /api/tickets/:id/comments`** — Add comment.

Request: `{ "message": "string", "createdBy": "userId" }`

Response `201` | `400` | `404`

### 2.3 Error Response Shape

All error responses use a consistent shape:

```json
{
  "error": "Human-readable summary",
  "details": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

| Code | When |
|------|------|
| `400` | Validation failure, invalid transition, `status` on general PATCH |
| `404` | Resource not found |
| `500` | Unexpected server error (no stack trace in response body) |

---

## 3. Validation (Zod)

All write endpoints and query params validated at the API boundary before reaching services.

| Field | Rules |
|-------|-------|
| `title` | Required, 1–200 chars, trimmed |
| `description` | Required, 1–5000 chars, trimmed |
| `priority` | Enum: `low`, `medium`, `high`, `critical` |
| `status` | Enum: `open`, `in_progress`, `resolved`, `closed`, `cancelled` |
| `createdBy` | Required; must reference existing user |
| `assignedTo` | Optional/nullable; must reference existing user if provided |
| `message` | Required, 1–2000 chars, trimmed |
| `search` | Optional, max 100 chars |
| `page` | Positive integer, default 1 |
| `limit` | Integer 1–100, default 20 |

---

## 4. Functional Requirements

| ID | Requirement |
|----|-------------|
| FR-01 | Create ticket with validation; default status `open` |
| FR-02 | Paginated ticket list, sorted by `createdAt` desc |
| FR-03 | Ticket detail with comments |
| FR-04 | Update title, description, priority; **no status via general PATCH** |
| FR-05 | Reassign to valid user or `null` |
| FR-06 | Status transitions enforced by backend only (see §1.2) |
| FR-07 | Append-only comments |
| FR-08 | Keyword search on title and description |
| FR-09 | Filter by status |
| FR-10 | List users for UI selectors |
| FR-11 | Seed users and tickets (all statuses, priorities, comments) |
| FR-12 | Frontend displays user-friendly errors for all API failures |
| FR-13 | Frontend shows only valid next statuses; on `400` rejection, display server error, no optimistic update, refetch/sync state |

---

## 5. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | Data survives application restart (SQLite file persistence) |
| NFR-02 | Zod validation on all write endpoints |
| NFR-03 | Consistent REST JSON API under `/api` |
| NFR-04 | TypeScript strict mode; no `any` unless justified in comment |
| NFR-05 | Vitest + Supertest integration tests; every status transition tested |
| NFR-06 | Documented dev workflow (migrate, seed, test) |
| NFR-07 | Ant Design UI with loading, empty, error states |
| NFR-08 | Acceptable performance at assessment scale (< 10k tickets) |
| NFR-09 | No secrets in repository, prompts, or source control |

---

## 6. Frontend UX Requirements

### 6.1 Pages

| Route | Page |
|-------|------|
| `/` | Ticket list (search, status filter, table) |
| `/tickets/new` | Create ticket form |
| `/tickets/:id` | Ticket detail (edit, status, reassign, comments) |

### 6.2 Reusable Components (minimum)

| Component | Purpose |
|-----------|---------|
| `AppLayout` | Header, nav, current-user selector |
| `TicketTable` | List with loading/empty/error |
| `TicketForm` | Create/edit with accessible labels |
| `StatusBadge` | Color-coded status tag |
| `PriorityTag` | Priority display |
| `StatusActions` | Valid next-status buttons only |
| `AssigneeSelect` | User dropdown for assign |
| `CommentList` | Comments with empty state |
| `CommentForm` | Add comment |
| `ErrorAlert` | API error display |
| `LoadingSpinner` | Consistent loading indicator |
| `EmptyState` | No-data placeholder |

### 6.3 Rejected Transition Handling

1. UI offers only valid next statuses (from shared transition map).
2. On `400` from status endpoint: show `message.error()` with API `error` text.
3. Do not optimistically update status.
4. Refetch ticket to sync displayed state.
5. Terminal tickets (`closed`, `cancelled`): hide status actions.

### 6.4 Accessibility

- Every form field has a visible label linked to its input.
- Error messages associated with fields where applicable.
- Sufficient color contrast via Ant Design defaults.

---

## 7. Testing Requirements

### 7.1 Integration Tests (Supertest)

| Suite | Coverage |
|-------|----------|
| `tickets.integration.test.ts` | CRUD, list, search, filter, pagination |
| `statusTransitions.integration.test.ts` | **Every** allowed transition + invalid transitions |
| `comments.integration.test.ts` | Add, validation, not found |
| `assign.integration.test.ts` | Reassign, unassign, invalid user |
| `persistence.integration.test.ts` | Data survives process restart |

### 7.2 Status Transition Test Matrix (Mandatory)

**Allowed (5 tests — each must pass with `200`):**

| # | From | To |
|---|------|-----|
| T-01 | `open` | `in_progress` |
| T-02 | `in_progress` | `resolved` |
| T-03 | `resolved` | `closed` |
| T-04 | `open` | `cancelled` |
| T-05 | `in_progress` | `cancelled` |

**Rejected (minimum 8 tests — each must return `400` and leave status unchanged):**

| # | From | To |
|---|------|-----|
| T-06 | `open` | `closed` |
| T-07 | `open` | `resolved` |
| T-08 | `in_progress` | `open` |
| T-09 | `resolved` | `in_progress` |
| T-10 | `resolved` | `cancelled` |
| T-11 | `closed` | `open` |
| T-12 | `cancelled` | `open` |
| T-13 | `open` | `open` (same status) |

**Additional:**

| # | Test |
|---|------|
| T-14 | `PATCH /api/tickets/:id` with `status` in body → `400` |
| T-15 | After each rejected transition, `GET` confirms status unchanged |

### 7.3 Unit Tests

- `canTransition()` pure function
- Zod schema edge cases (optional, recommended)

---

## 8. Seed Data

| Entity | Minimum |
|--------|---------|
| Users | 3+ with distinct roles |
| Tickets | 5+ covering all five statuses |
| Comments | 1+ ticket with comments |

---

## 9. Security and Secrets

- **Never** commit `.env`, `*.db`, API keys, tokens, or passwords.
- **Never** paste real credentials into AI prompts or workflow files.
- `.env.example` contains safe placeholders only.
- `.gitignore` excludes `.env`, `*.db`, `node_modules`, `dist`.
- README instructs: `cp .env.example .env`

---

## 10. Out of Scope (Stretch — Blocked Until Core Complete)

- Authentication, RBAC, sessions
- Email notifications
- File attachments
- Ticket/comment delete
- Audit log / history beyond `updatedAt`
- WebSockets / real-time
- Multi-tenancy
- Filter by priority or assignee
- Comment text in search
- OpenAPI/Swagger
- Frontend RTL/component test suite
- Optimistic UI updates

**Rule:** Do not implement any Stretch item until all Core tasks are complete and all Core acceptance criteria pass.

---

## 11. Assumptions

| ID | Assumption |
|----|------------|
| A-01 | No authentication |
| A-02 | Current user selected from seeded users in UI |
| A-03 | Search matches title and description only |
| A-04 | `assignedTo` nullable (unassigned allowed) |
| A-05 | Comments allowed on tickets in any status |
| A-06 | Terminal tickets cannot change status; other fields may be editable |
| A-07 | User `role` is informational only |
| A-08 | Pagination: page=1, limit=20 |
