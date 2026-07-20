# Requirements Analysis — Support Ticket Management System

## 1. Overview

A full-stack support ticket management application that allows users to create, view, update, and manage support tickets through a defined lifecycle. The system supports ticket reassignment, threaded comments, keyword search, and status filtering. Data is persisted in SQLite. Authentication is explicitly **out of scope** for the core exercise.

### Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, TypeScript, Vite, Ant Design |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite with Prisma ORM |
| Validation | Zod |
| Testing | Vitest, Supertest |

---

## 2. Domain Model

### 2.1 User

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID / auto-increment | Primary key |
| `name` | string | Display name |
| `email` | string | Unique identifier for display |
| `role` | enum | e.g. `agent`, `admin`, `customer` — stored but not enforced without auth |

### 2.2 Ticket

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID / auto-increment | Primary key |
| `title` | string | Required, searchable |
| `description` | string | Required, searchable |
| `priority` | enum | `low`, `medium`, `high`, `critical` |
| `status` | enum | `open`, `in_progress`, `resolved`, `closed`, `cancelled` |
| `assignedTo` | FK → User | Nullable (unassigned tickets allowed) |
| `createdBy` | FK → User | Required |
| `createdAt` | datetime | Auto-set on create |
| `updatedAt` | datetime | Auto-updated on change |

### 2.3 Comment

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID / auto-increment | Primary key |
| `ticketId` | FK → Ticket | Required |
| `message` | string | Required |
| `createdBy` | FK → User | Required |
| `createdAt` | datetime | Auto-set on create |

### 2.4 Entity Relationships

```
User 1──* Ticket (createdBy)
User 1──* Ticket (assignedTo)
User 1──* Comment (createdBy)
Ticket 1──* Comment
```

---

## 3. Functional Requirements

### FR-01: Ticket Creation

- The system shall allow creating a ticket with `title`, `description`, `priority`, `createdBy`, and optionally `assignedTo`.
- New tickets default to status `open`.
- Backend validates all required fields and rejects invalid input with a `400` response.

### FR-02: Ticket Listing

- The system shall return a paginated list of tickets.
- Each list item includes key summary fields: `id`, `title`, `priority`, `status`, `assignedTo`, `createdBy`, `createdAt`, `updatedAt`.
- List supports sorting by `createdAt` (newest first by default).

### FR-03: Ticket Detail View

- The system shall return a single ticket by ID including all ticket fields and its associated comments (ordered by `createdAt` ascending).
- Returns `404` if the ticket does not exist.

### FR-04: Ticket Update

- The system shall allow updating mutable fields: `title`, `description`, `priority`.
- Status changes are handled separately via the status transition rules (FR-06).
- Returns `404` for unknown ticket ID; `400` for invalid input.

### FR-05: Ticket Reassignment

- The system shall allow changing `assignedTo` to a valid user ID or `null` (unassign).
- Reassignment is permitted regardless of ticket status unless product rules restrict terminal states (see assumptions).
- Returns `404` for unknown ticket or assignee; `400` for invalid user ID.

### FR-06: Status Transitions

The backend shall enforce the following allowed transitions and reject all others with `400`:

| From | To |
|------|----|
| `open` | `in_progress` |
| `in_progress` | `resolved` |
| `resolved` | `closed` |
| `open` | `cancelled` |
| `in_progress` | `cancelled` |

**Rejected transitions include (non-exhaustive):**

- Any transition from `resolved`, `closed`, or `cancelled`
- `open` → `resolved`, `open` → `closed`
- `in_progress` → `open` (no reopen)
- `resolved` → `in_progress`, `resolved` → `cancelled`
- Skipping steps (e.g. `open` → `closed`)

### FR-07: Add Comments

- The system shall allow adding a comment to an existing ticket with `message` and `createdBy`.
- Comments are append-only (no edit or delete in core scope).
- Returns `404` for unknown ticket; `400` for empty/invalid message.

### FR-08: Keyword Search

- The system shall support a `search` query parameter that matches tickets where the keyword appears in `title` or `description` (case-insensitive).
- Search can be combined with status filter and pagination.

### FR-09: Filter by Status

- The system shall support a `status` query parameter to filter the ticket list.
- Omitting the parameter returns tickets of all statuses.

### FR-10: User Listing (Supporting)

- The system shall expose a read-only list of seeded users for UI selectors (assignee, created-by context) since authentication is out of scope.

### FR-11: Seed Data

- The database shall be seeded with a representative set of users and tickets covering all statuses, priorities, and at least one ticket with comments.

### FR-12: Frontend Error Handling

- The frontend shall display user-friendly error messages for API failures (validation errors, not found, invalid transitions, network errors).
- Form fields shall show field-level validation feedback where applicable.

---

## 4. Non-Functional Requirements

### NFR-01: Persistence

- All data must survive server restarts via SQLite file storage.

### NFR-02: Input Validation

- All write endpoints validate request bodies with Zod schemas on the backend.
- Validation errors return `400` with a structured error payload (field + message).

### NFR-03: API Consistency

- RESTful JSON API under `/api` prefix.
- Consistent error response shape across endpoints.

### NFR-04: Type Safety

- End-to-end TypeScript on frontend and backend.
- Shared or mirrored types for API contracts.

### NFR-05: Testability

- Backend route and service logic covered by Vitest + Supertest integration tests.
- Critical paths tested: CRUD, status transitions (allowed + rejected), search/filter, validation failures.

### NFR-06: Developer Experience

- Single-command dev workflow (concurrent frontend + backend).
- Prisma migrations and seed script documented in README.

### NFR-07: UI Usability

- Ant Design components for forms, tables, modals, and feedback (message/notification).
- Responsive layout sufficient for desktop demo use.

### NFR-08: Performance (Baseline)

- Acceptable for demo/assessment scale (< 10k tickets); no advanced caching required.

---

## 5. Assumptions

| # | Assumption | Rationale |
|---|------------|-----------|
| A-01 | No authentication or authorization | Explicitly out of core scope |
| A-02 | A "current user" is selected in the UI from seeded users | Simulates actor context without auth |
| A-03 | Priority values: `low`, `medium`, `high`, `critical` | Not specified; standard support tiers |
| A-04 | Status values use snake_case in API/DB: `open`, `in_progress`, `resolved`, `closed`, `cancelled` | Consistent with transition rules |
| A-05 | Keyword search matches `title` and `description` only | Most common interpretation; comments excluded unless clarified |
| A-06 | Search is case-insensitive partial match | Standard UX expectation |
| A-07 | `assignedTo` is nullable (tickets can be unassigned) | Common support workflow |
| A-08 | Comments can be added to tickets in any status including `closed` and `cancelled` | Audit trail; no rule forbids it |
| A-09 | Tickets in terminal states (`closed`, `cancelled`) cannot change status but title/description/priority may still be editable | Conservative default; reassignment allowed unless PO says otherwise |
| A-10 | User `role` is informational only in core scope | No auth means no role-based access control |
| A-11 | Pagination defaults: `page=1`, `limit=20` | Reasonable default for list views |
| A-12 | Monorepo layout: `/server` and `/client` directories | Matches `.env.example` split |
| A-13 | CORS enabled for `CLIENT_URL` | Required for local dev |
| A-14 | No soft delete; records are permanent | Not specified; keeps schema simple |
| A-15 | No comment edit/delete in core scope | Not in requirements |

---

## 6. Product Owner Clarification Questions

| # | Question | Impact |
|---|----------|--------|
| PO-01 | Should keyword search include comment text? | Search implementation scope |
| PO-02 | Can multiple statuses be filtered at once (e.g. `open` + `in_progress`)? | API query parameter design |
| PO-03 | Are tickets in `closed` or `cancelled` status editable (title, description, priority)? | Update endpoint rules |
| PO-04 | Can `closed` or `cancelled` tickets be reassigned? | Reassignment validation |
| PO-05 | Should reassignment be a separate API action or part of general ticket update? | API design |
| PO-06 | Is there a maximum length for title, description, and comment message? | Validation rules |
| PO-07 | Should the list support filtering by priority or assignee in addition to status? | Scope creep vs. nice-to-have |
| PO-08 | What user roles exist and do they affect any UI behavior (even without auth)? | Seed data, UI labels |
| PO-09 | Should status change and reassignment be separate UI actions or combined in one form? | Frontend UX |
| PO-10 | Is pagination required or is a full list acceptable for the exercise? | List endpoint complexity |
| PO-11 | Should creating a ticket require an assignee, or is unassigned the default? | Create form validation |
| PO-12 | Are there business rules tying priority to SLA or auto-escalation? | Out of scope likely, but confirm |

---

## 7. Edge Cases

| # | Scenario | Expected Behavior |
|---|----------|-------------------|
| EC-01 | Create ticket with non-existent `createdBy` user ID | `400` validation error |
| EC-02 | Reassign to non-existent user ID | `400` or `404` with clear message |
| EC-03 | Update/status change on non-existent ticket | `404` |
| EC-04 | Invalid status transition (e.g. `open` → `closed`) | `400` with transition error message |
| EC-05 | Transition from terminal state (`closed`, `cancelled`) | `400` rejected |
| EC-06 | Empty or whitespace-only title/description/message | `400` validation error |
| EC-07 | Search with empty string | Treat as no filter (return all) |
| EC-08 | Search with no matches | Return empty list, not error |
| EC-09 | Filter by invalid status value | `400` validation error |
| EC-10 | Concurrent updates to same ticket | Last write wins (acceptable at this scale) |
| EC-11 | Add comment to deleted/non-existent ticket | `404` |
| EC-12 | Very long input strings | Rejected at validation max length |
| EC-13 | Special characters and Unicode in search | Handled correctly (case-insensitive LIKE) |
| EC-14 | Ticket with `assignedTo = null` displayed in UI | Show "Unassigned" placeholder |
| EC-15 | API called with malformed JSON | `400` parse error |
| EC-16 | Database file missing on first run | Migrations create schema; seed populates data |

---

## 8. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Ambiguous search scope (title only vs. comments) | Medium | Medium | Document assumption A-05; easy to extend later |
| Status transition logic scattered across routes | Medium | High | Centralize in a dedicated service/validator |
| No auth leads to unrealistic `createdBy` spoofing | Low | Low | Accept for exercise; use UI user selector |
| SQLite concurrency limits under load | Low | Low | Acceptable for assessment; document limitation |
| Frontend/backend type drift | Medium | Medium | Shared types or generated API client |
| Insufficient test coverage on transition matrix | Medium | High | Table-driven tests for all allowed + rejected transitions |
| Prisma seed/migration ordering issues | Medium | Medium | Document setup steps; idempotent seed script |
| Ant Design bundle size / config overhead | Low | Low | Import components on demand where practical |
| Unclear terminal-state edit rules cause rework | Medium | Medium | Flag in PO questions; pick conservative default |
| CORS misconfiguration blocks frontend | Medium | Medium | Use `CLIENT_URL` from `.env.example` |

---

## 9. Out of Scope (Explicit)

- User authentication and session management
- Role-based access control
- Email notifications
- File attachments on tickets or comments
- Ticket history / audit log (beyond `updatedAt`)
- Real-time updates (WebSockets)
- Multi-tenancy
- Comment edit/delete
- Ticket deletion
- Advanced reporting or analytics

---

## 10. High-Level API Surface (Reference)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/api/users` | List users (for selectors) |
| `GET` | `/api/tickets` | List tickets (`search`, `status`, `page`, `limit`) |
| `POST` | `/api/tickets` | Create ticket |
| `GET` | `/api/tickets/:id` | Get ticket with comments |
| `PATCH` | `/api/tickets/:id` | Update ticket fields |
| `PATCH` | `/api/tickets/:id/status` | Change status (validated transitions) |
| `PATCH` | `/api/tickets/:id/assign` | Reassign ticket |
| `POST` | `/api/tickets/:id/comments` | Add comment |

> Exact endpoint naming may be refined during implementation; status change and reassignment may alternatively be subsumed into `PATCH /api/tickets/:id` with discriminated payload fields.

---

## 11. Success Criteria (Summary)

The system is complete when a user can:

1. Browse, search, and filter tickets in the UI
2. Create a new ticket and view its detail page
3. Update ticket details, reassign, and progress status through valid transitions
4. Add comments to tickets
5. See clear error messages for invalid actions
6. Run against a seeded SQLite database with reproducible setup
7. Pass automated tests covering core API behavior
