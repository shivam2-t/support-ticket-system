# Acceptance Criteria — Support Ticket Management System

> **Workflow copy** for Cursor implementation. Each criterion maps to tasks in `tasks.md` and requirements in `spec.md`.

Format: **Given / When / Then**

---

## Traceability Index

| AC | Summary | Tasks |
|----|---------|-------|
| AC-01 | Seed data | T-2.4, T-2.5 |
| AC-02 | Create ticket success | T-3.5, T-8.2 |
| AC-03 | Create validation failure | T-3.4, T-8.2, T-8.3 |
| AC-04 | List tickets | T-3.6, T-7.2 |
| AC-05 | View ticket detail | T-3.7, T-8.4 |
| AC-06 | Ticket not found | T-3.7, T-6.3 |
| AC-07 | Update ticket fields | T-3.8, T-8.5 |
| AC-08 | Reassign success | T-4.3, T-8.6 |
| AC-09 | Unassign | T-4.3, T-8.6 |
| AC-10 | Reassign invalid user | T-4.3, T-6.5 |
| AC-11 | Allowed status transitions | T-4.1, T-4.2, T-5.2, T-8.7 |
| AC-12 | Rejected status transitions | T-4.1, T-4.2, T-5.2 |
| AC-12a | Status blocked on general PATCH | T-3.8, T-5.2 |
| AC-13 | Add comment success | T-4.4, T-8.8 |
| AC-14 | Comment validation failure | T-4.4, T-6.4 |
| AC-15 | Comment ticket not found | T-4.4, T-6.4 |
| AC-16 | Keyword search | T-3.6, T-5.1, T-7.3 |
| AC-17 | Search no results | T-5.1, T-7.4 |
| AC-18 | Filter by status | T-3.6, T-5.1, T-7.3 |
| AC-19 | Combined search and filter | T-5.1, T-7.3 |
| AC-20 | List users | T-3.3, T-6.2 |
| AC-21 | Frontend ticket list | T-7.1–T-7.4 |
| AC-22 | Frontend create ticket | T-8.1–T-8.2 |
| AC-23 | Frontend create validation errors | T-8.2, T-8.3 |
| AC-24 | Frontend detail and comments | T-8.4, T-8.8 |
| AC-25 | Frontend status change | T-8.7 |
| AC-26 | Frontend reassignment | T-8.6 |
| AC-27 | Frontend network/server errors | T-6.1, T-9.2 |
| AC-28 | Backend transition integration tests | T-5.2 |
| AC-29 | Backend CRUD integration tests | T-5.1, T-5.3, T-5.4 |
| AC-30 | Persistence after restart | T-5.5, T-2.3 |
| AC-31 | No secrets in repository | T-1.3, T-1.4, T-9.3 |
| AC-32 | TypeScript strict, no unjustified `any` | T-1.2, T-9.1 |

---

## AC-01: Seed Data

**Given** a fresh database after migration and seed  
**When** the application starts  
**Then** at least 3 users exist with distinct roles  
**And** at least 5 tickets exist covering all five statuses  
**And** at least one ticket has one or more comments

---

## AC-02: Create Ticket — Success

**Given** a valid user ID for `createdBy`  
**When** the client submits `POST /api/tickets` with `title`, `description`, `priority`, and `createdBy`  
**Then** the response status is `201`  
**And** the response body includes the new ticket with `status` = `open`  
**And** `createdAt` and `updatedAt` are set  
**And** the ticket is persisted in SQLite

---

## AC-03: Create Ticket — Validation Failure

**Given** a create ticket request  
**When** required fields are missing, empty, or invalid  
**Then** the response status is `400`  
**And** the response body contains field-level error details  
**And** no ticket is created

---

## AC-04: List Tickets

**Given** multiple tickets exist  
**When** the client requests `GET /api/tickets`  
**Then** the response status is `200`  
**And** the response includes a paginated list with summary fields  
**And** results are sorted by `createdAt` descending

---

## AC-05: View Ticket Detail

**Given** a ticket with comments  
**When** the client requests `GET /api/tickets/:id`  
**Then** the response status is `200`  
**And** all ticket fields and comments (ascending `createdAt`) are included

---

## AC-06: View Ticket — Not Found

**Given** no ticket exists with ID `:id`  
**When** the client requests `GET /api/tickets/:id`  
**Then** the response status is `404` with an error message

---

## AC-07: Update Ticket Fields

**Given** an existing ticket  
**When** the client submits `PATCH /api/tickets/:id` with valid `title`, `description`, or `priority`  
**Then** the response status is `200`  
**And** updated fields are reflected  
**And** `updatedAt` is newer

---

## AC-08: Reassign Ticket — Success

**Given** an existing ticket and valid user ID  
**When** the client submits `PATCH /api/tickets/:id/assign` with `assignedTo` set to that user ID  
**Then** the response status is `200` and `assignedTo` is updated

---

## AC-09: Reassign Ticket — Unassign

**Given** an assigned ticket  
**When** the client submits reassignment with `assignedTo` = `null`  
**Then** the response status is `200` and the ticket is unassigned

---

## AC-10: Reassign Ticket — Invalid User

**Given** an existing ticket  
**When** reassignment uses a non-existent user ID  
**Then** the response status is `400` or `404` and assignee is unchanged

---

## AC-11: Status Transition — Allowed

**Given** a ticket in `fromStatus`  
**When** the client requests `PATCH /api/tickets/:id/status` with `toStatus`  
**Then** the transition succeeds with `200` **only** for:

| fromStatus | toStatus |
|------------|----------|
| `open` | `in_progress` |
| `in_progress` | `resolved` |
| `resolved` | `closed` |
| `open` | `cancelled` |
| `in_progress` | `cancelled` |

**And** `updatedAt` is updated

---

## AC-12: Status Transition — Rejected

**Given** a ticket in any status  
**When** the client requests a transition not listed in AC-11  
**Then** the response status is `400`  
**And** the ticket status is unchanged  
**And** the error message indicates the transition is not allowed  
**And** rejection is enforced by the backend even when bypassing the UI

**Minimum rejected examples:** `open`→`closed`, `open`→`resolved`, `in_progress`→`open`, `resolved`→`in_progress`, `resolved`→`cancelled`, `closed`→any, `cancelled`→any

---

## AC-12a: Status Blocked on General Update

**Given** an existing ticket  
**When** the client submits `PATCH /api/tickets/:id` with a `status` field  
**Then** the response status is `400`  
**And** the ticket status is unchanged

---

## AC-13: Add Comment — Success

**Given** an existing ticket  
**When** the client submits `POST /api/tickets/:id/comments` with valid `message` and `createdBy`  
**Then** the response status is `201`  
**And** the comment is persisted and appears on subsequent GET

---

## AC-14: Add Comment — Validation Failure

**Given** an existing ticket  
**When** the comment has empty or missing `message`  
**Then** the response status is `400` and no comment is created

---

## AC-15: Add Comment — Ticket Not Found

**Given** no ticket with ID `:id`  
**When** the client posts a comment  
**Then** the response status is `404`

---

## AC-16: Search by Keyword

**Given** tickets with varied titles and descriptions  
**When** the client requests `GET /api/tickets?search=<keyword>`  
**Then** only tickets matching title or description (case-insensitive) are returned

---

## AC-17: Search — No Results

**Given** no matching tickets  
**When** the client searches with a keyword  
**Then** the response is `200` with an empty list

---

## AC-18: Filter by Status

**Given** tickets with mixed statuses  
**When** the client requests `GET /api/tickets?status=<status>`  
**Then** only tickets with that status are returned

---

## AC-19: Combined Search and Filter

**Given** mixed tickets  
**When** the client requests `GET /api/tickets?search=<keyword>&status=<status>`  
**Then** results match both criteria

---

## AC-20: List Users

**Given** seeded users  
**When** the client requests `GET /api/users`  
**Then** the response is `200` with `id`, `name`, `email`, `role` for each user

---

## AC-21: Frontend — Ticket List Page

**Given** the frontend is connected to the API  
**When** the user opens the ticket list  
**Then** tickets display in a table with title, priority, status, assignee, dates  
**And** search and status filter work  
**And** loading, empty, and error states are handled

---

## AC-22: Frontend — Create Ticket

**Given** the create ticket form  
**When** the user submits valid fields  
**Then** a success notification appears  
**And** the user navigates to the new ticket or sees it in the list

---

## AC-23: Frontend — Create Validation Errors

**Given** invalid create form submission  
**When** the API returns `400`  
**Then** field-level or form-level errors display  
**And** the user can correct and resubmit

---

## AC-24: Frontend — Ticket Detail and Comments

**Given** a ticket detail page  
**When** it loads  
**Then** all fields and comments display  
**And** the user can add a comment that appears after submission  
**And** loading and error states are handled

---

## AC-25: Frontend — Status Change

**Given** the user views a non-terminal ticket  
**Then** only valid next-status actions are shown  

**When** the user performs a valid transition  
**Then** the UI reflects the new status  

**When** the backend rejects with `400`  
**Then** an error notification shows the server message  
**And** the displayed status is unchanged (no optimistic update)  
**And** the user remains on the detail page  

**Given** a `closed` or `cancelled` ticket  
**Then** no status-change actions are shown

---

## AC-26: Frontend — Reassignment

**Given** the user views a ticket  
**When** they select a new assignee and save  
**Then** the assignee updates in the UI  
**When** the API returns an error  
**Then** an error notification is shown

---

## AC-27: Frontend — Network and Server Errors

**Given** the API is unreachable or returns `500`  
**When** the user performs any action  
**Then** a user-friendly error is shown (not a raw stack trace)

---

## AC-28: Backend Tests — Status Transition Matrix

**Given** the backend test suite  
**When** Vitest + Supertest run  
**Then** all five allowed transitions (T-01–T-05) pass with `200`  
**And** all rejected transitions (T-06–T-13) return `400`  
**And** AC-12a (`status` on general PATCH) is covered (T-14)  
**And** after each rejection, GET confirms status unchanged (T-15)

---

## AC-29: Backend Tests — CRUD and Comments

**Given** the backend test suite  
**When** Vitest + Supertest run  
**Then** create, list, get, update, reassign, and add-comment flows pass via HTTP integration tests

---

## AC-30: Persistence After Restart

**Given** tickets and comments created or seeded  
**When** the backend server is stopped and restarted  
**Then** all users, tickets, and comments remain retrievable via the API  
**And** no re-seeding is required

---

## AC-31: No Secrets in Repository

**Given** the repository source tree  
**Then** no `.env` with real credentials is committed  
**And** `.env.example` has safe placeholders only  
**And** `.gitignore` excludes `.env`, `*.db`, `node_modules`  
**And** no API keys, tokens, or passwords appear in source, tests, docs, or workflow prompts

---

## AC-32: TypeScript Strict Mode

**Given** `client/` and `server/` tsconfig  
**Then** `"strict": true` is enabled in both  
**And** no `any` types exist without an inline justification comment

---

## Definition of Done

- [ ] All tasks in `tasks.md` complete
- [ ] AC-01 through AC-32 pass
- [ ] `npm test` passes in `server/`
- [ ] README documents setup, migrate, seed, test
- [ ] Controller / service / repository separation verified
- [ ] Zod validation on all write endpoints
- [ ] Centralized error middleware in use
- [ ] Status transitions enforced only by backend
- [ ] Frontend has loading, empty, and error states on all data views
- [ ] Accessible form labels on all forms
- [ ] No secrets committed
- [ ] No Stretch work started before Core complete
