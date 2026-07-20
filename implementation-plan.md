# Implementation Plan — Support Ticket Management System

## 1. Approach Summary

Build a monorepo with separate `server/` and `client/` packages. Implement the backend API first with Prisma schema, Zod validation, and Supertest coverage — especially the status transition matrix. Then build the React frontend against the API contract, using Ant Design for UI and a seeded user selector to simulate the current actor (no auth).

**Key design decisions:**

- Centralize status transition rules in a single backend module (table-driven validator)
- Separate endpoints for status change and reassignment to keep validation explicit
- Case-insensitive keyword search on `title` and `description` via Prisma `contains` with `mode: 'insensitive'` (or raw SQL fallback if SQLite mode unsupported)
- Paginated list endpoint with `search` and `status` query params
- Idempotent Prisma seed script for reproducible demo data

---

## 2. Project Structure

```
support-ticket-system/
├── client/                  # React + Vite + Ant Design
│   ├── src/
│   │   ├── api/             # API client functions
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # TicketList, TicketDetail, CreateTicket
│   │   ├── types/           # Frontend types (mirror API)
│   │   ├── hooks/           # useCurrentUser, etc.
│   │   └── App.tsx
│   └── package.json
├── server/                  # Express + Prisma
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── routes/          # ticket, comment, user routes
│   │   ├── services/        # business logic
│   │   ├── validators/      # Zod schemas
│   │   ├── middleware/      # error handler, validate
│   │   ├── lib/             # prisma client, statusTransitions
│   │   └── index.ts
│   └── package.json
├── .env.example
├── package.json             # root scripts (optional workspace)
└── README.md
```

---

## 3. Milestones

### M1: Project Scaffolding (Day 1)

**Goal:** Runnable empty shell for frontend and backend.

| Task | Deliverable |
|------|-------------|
| Initialize monorepo / workspace layout | `client/`, `server/` directories |
| Configure TypeScript, ESLint baseline | `tsconfig.json` in each package |
| Set up Express server with health check | `GET /api/health` → `200` |
| Set up Vite + React + Ant Design | Dev server on port 5173 |
| Configure CORS using `CLIENT_URL` | Frontend can call backend |
| Add root/dev scripts | `npm run dev` starts both |

**Exit criteria:** Both servers start; frontend shows placeholder page; health check passes.

---

### M2: Database Schema and Seed (Day 1–2)

**Goal:** Persistent data model with sample data.

| Task | Deliverable |
|------|-------------|
| Define Prisma schema for User, Ticket, Comment | `schema.prisma` |
| Add enums: Priority, Status, Role | Typed enums in Prisma |
| Create initial migration | SQLite `dev.db` |
| Write seed script | ≥3 users, ≥5 tickets (all statuses), comments |
| Document DB commands | migrate, seed in README |

**Prisma schema sketch:**

```
enum Role { agent, admin, customer }
enum Priority { low, medium, high, critical }
enum Status { open, in_progress, resolved, closed, cancelled }

User    → ticketsCreated, ticketsAssigned, comments
Ticket  → createdBy, assignedTo (optional), comments
Comment → ticket, createdBy
```

**Exit criteria:** `npx prisma migrate dev` and `npx prisma db seed` succeed; data queryable.

---

### M3: Backend API — Core CRUD (Day 2–3)

**Goal:** Ticket and user endpoints with validation.

| Task | Endpoint | Notes |
|------|----------|-------|
| List users | `GET /api/users` | Read-only |
| List tickets | `GET /api/tickets` | Pagination, search, status filter |
| Create ticket | `POST /api/tickets` | Default status `open` |
| Get ticket | `GET /api/tickets/:id` | Include comments + user refs |
| Update ticket | `PATCH /api/tickets/:id` | title, description, priority |

| Component | Responsibility |
|-----------|----------------|
| Zod schemas | Request validation per endpoint |
| `ticketService` | Prisma queries, business rules |
| `errorMiddleware` | Consistent `{ error, details? }` JSON |
| `validate` middleware | Parse body/query with Zod |

**Exit criteria:** All CRUD endpoints work via manual testing (curl/Postman); validation errors return `400`.

---

### M4: Backend API — Status, Reassign, Comments (Day 3–4)

**Goal:** Workflow rules and comments enforced server-side.

| Task | Endpoint | Notes |
|------|----------|-------|
| Status transition | `PATCH /api/tickets/:id/status` | Uses transition validator |
| Reassign | `PATCH /api/tickets/:id/assign` | Accept user ID or null |
| Add comment | `POST /api/tickets/:id/comments` | Append-only |

**Status transition module (`statusTransitions.ts`):**

```typescript
const ALLOWED: Record<Status, Status[]> = {
  open: ['in_progress', 'cancelled'],
  in_progress: ['resolved', 'cancelled'],
  resolved: ['closed'],
  closed: [],
  cancelled: [],
};

function canTransition(from: Status, to: Status): boolean
```

**Exit criteria:** Allowed transitions succeed; all others return `400` with clear message.

---

### M5: Backend Tests (Day 4)

**Goal:** Automated confidence in API behavior.

| Test file | Coverage |
|-----------|----------|
| `tickets.test.ts` | CRUD, list, search, filter |
| `statusTransitions.test.ts` | All 5 allowed + ≥8 rejected transitions |
| `comments.test.ts` | Add comment, validation, not found |
| `assign.test.ts` | Reassign, unassign, invalid user |

**Setup:**

- Use separate test DB (`file:./test.db`) or reset between tests
- Supertest against Express app instance
- Vitest as test runner

**Exit criteria:** `npm test` passes in `server/`; transition matrix fully covered.

---

### M6: Frontend — API Layer and Layout (Day 4–5)

**Goal:** Connected frontend shell.

| Task | Deliverable |
|------|-------------|
| API client (`fetch` wrapper) | Typed functions per endpoint |
| Error parsing utility | Maps API errors to user messages |
| App layout with Ant Design | Header, navigation, content area |
| Current user selector | Dropdown of seeded users (persist in localStorage) |
| React Router setup | Routes: `/`, `/tickets/new`, `/tickets/:id` |

**Exit criteria:** User can be selected; API errors surface as Ant Design `message.error()`.

---

### M7: Frontend — Ticket List (Day 5)

**Goal:** Browse, search, and filter tickets.

| Task | Deliverable |
|------|-------------|
| Ticket list page | Ant Design `Table` with pagination |
| Search input | Debounced keyword search |
| Status filter | `Select` with all statuses + "All" |
| Priority/status tags | Color-coded `Tag` components |
| Navigation | Row click → detail; "Create" button |

**Exit criteria:** AC-21 satisfied; list reflects search and filter params.

---

### M8: Frontend — Create and Detail (Day 5–6)

**Goal:** Full ticket lifecycle in UI.

| Task | Deliverable |
|------|-------------|
| Create ticket form | Form with title, description, priority, assignee |
| Ticket detail page | All fields, status badge, assignee info |
| Edit ticket | Inline or modal for title, description, priority |
| Status actions | Buttons/dropdown showing only valid next statuses |
| Reassign control | User select + save |
| Comments section | List + add form |

**Exit criteria:** AC-22 through AC-26 satisfied.

---

### M9: Integration, Polish, and Documentation (Day 6)

**Goal:** Production-ready demo.

| Task | Deliverable |
|------|-------------|
| End-to-end manual test pass | All acceptance criteria verified |
| README | Setup, env vars, commands, architecture overview |
| Error edge cases | Empty states, loading spinners, 404 page |
| Final test run | All Vitest suites green |

**Exit criteria:** Definition of Done in `acceptance-criteria.md` met.

---

## 4. Implementation Order (Dependency Graph)

```mermaid
graph TD
    M1[M1: Scaffolding] --> M2[M2: Database & Seed]
    M2 --> M3[M3: Core CRUD API]
    M3 --> M4[M4: Status, Reassign, Comments]
    M4 --> M5[M5: Backend Tests]
    M3 --> M6[M6: Frontend API & Layout]
    M6 --> M7[M7: Ticket List]
    M7 --> M8[M8: Create & Detail]
    M5 --> M9[M9: Integration & Docs]
    M8 --> M9
```

---

## 5. API Contract Summary

### Tickets

**`GET /api/tickets`**

| Query param | Type | Description |
|-------------|------|-------------|
| `search` | string | Keyword match on title/description |
| `status` | Status | Filter by status |
| `page` | number | Page number (default 1) |
| `limit` | number | Page size (default 20) |

Response: `{ data: TicketSummary[], meta: { page, limit, total } }`

**`POST /api/tickets`**

```json
{
  "title": "string",
  "description": "string",
  "priority": "low | medium | high | critical",
  "createdBy": "userId",
  "assignedTo": "userId | null"
}
```

**`PATCH /api/tickets/:id`**

```json
{
  "title": "string?",
  "description": "string?",
  "priority": "Priority?"
}
```

**`PATCH /api/tickets/:id/status`**

```json
{ "status": "in_progress" }
```

**`PATCH /api/tickets/:id/assign`**

```json
{ "assignedTo": "userId | null" }
```

**`POST /api/tickets/:id/comments`**

```json
{
  "message": "string",
  "createdBy": "userId"
}
```

### Error Response Shape

```json
{
  "error": "Human-readable summary",
  "details": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

---

## 6. Validation Rules (Zod)

| Field | Rules |
|-------|-------|
| `title` | Required, 1–200 chars, trimmed |
| `description` | Required, 1–5000 chars, trimmed |
| `priority` | Enum: low, medium, high, critical |
| `status` | Enum: open, in_progress, resolved, closed, cancelled |
| `createdBy` | Required UUID/int; must reference existing user |
| `assignedTo` | Optional/nullable; must reference existing user if provided |
| `message` | Required, 1–2000 chars, trimmed |
| `search` | Optional, max 100 chars |
| `page` | Positive integer, default 1 |
| `limit` | 1–100, default 20 |

---

## 7. Frontend Pages

| Route | Page | Key Components |
|-------|------|----------------|
| `/` | Ticket List | Table, Search, StatusFilter, CreateButton |
| `/tickets/new` | Create Ticket | Form, UserSelect, PrioritySelect |
| `/tickets/:id` | Ticket Detail | Descriptions, StatusActions, AssignSelect, CommentList, CommentForm |

### UX Notes

- Show only **valid next statuses** as action buttons (derived from same transition map or API metadata)
- Display user names (not just IDs) by resolving from users list
- Use Ant Design `Spin` during loading, `Empty` for no results
- Persist selected "current user" in `localStorage` for convenience

---

## 8. Testing Strategy

| Layer | Tool | Focus |
|-------|------|-------|
| Backend integration | Vitest + Supertest | API contracts, transitions, validation |
| Backend unit | Vitest | `canTransition()`, Zod schemas |
| Frontend | Manual + optional component tests | Forms, error display |

**Priority test cases:**

1. Full ticket lifecycle: create → in_progress → resolved → closed
2. Cancellation from open and in_progress
3. Rejected transitions from each status
4. Search + filter combination
5. Comment creation and retrieval
6. Invalid input rejection

---

## 9. Environment and Scripts

| Variable | Purpose |
|----------|---------|
| `PORT` | Backend port (5000) |
| `DATABASE_URL` | SQLite path |
| `CLIENT_URL` | CORS origin |
| `VITE_API_BASE_URL` | Frontend API base |

**Target scripts:**

```json
{
  "dev": "concurrently server + client dev",
  "build": "build client + compile server",
  "test": "run server tests",
  "db:migrate": "prisma migrate dev",
  "db:seed": "prisma db seed"
}
```

---

## 10. Risks During Implementation

| Risk | Mitigation |
|------|------------|
| SQLite case-insensitive search limitations | Use `contains` with lowercase normalization in app layer if needed |
| Scope creep (extra filters, auth) | Stick to acceptance criteria; defer extras |
| Frontend/backend parallel work on unset contract | Finalize API contract in M3 before M6 |
| Test DB pollution | Reset DB in `beforeEach` or use transaction rollback |

---

## 11. Post-MVP Enhancements (Deferred)

- Filter by priority and assignee
- Ticket activity/history log
- Comment search inclusion
- Role-based UI hints
- Optimistic UI updates
- Frontend automated tests (React Testing Library)
- OpenAPI/Swagger documentation
