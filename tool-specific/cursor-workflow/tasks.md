# Implementation Tasks — Support Ticket Management System

> **Ordered task list with acceptance-criteria traceability.** Complete tasks in phase order. Do not start Stretch work until all Core tasks are marked done.

**Legend:** `→ AC-XX` links each task to acceptance criteria in `acceptance-criteria.md`.

---

## Phase 1: Scaffolding and Tooling

### T-1.1 — Initialize monorepo layout
- Create `client/` and `server/` packages with `package.json`
- Add root scripts: `dev`, `build`, `test`
- **→ AC-32**

### T-1.2 — Configure TypeScript strict mode
- `tsconfig.json` in `client/` and `server/` with `"strict": true`
- Enable `noImplicitAny`, `strictNullChecks`
- Document rule: no `any` unless justified with comment
- **→ AC-32**

### T-1.3 — Configure `.gitignore`
- Exclude `.env`, `*.db`, `node_modules`, `dist`, build artifacts
- **→ AC-31**

### T-1.4 — Verify `.env.example` and secrets policy
- Ensure `.env.example` has placeholders only (no real credentials)
- README section: copy `.env.example` to `.env`; never commit `.env`
- **→ AC-31**

### T-1.5 — Express server shell
- `server/src/index.ts` with Express app
- `GET /api/health` → `200`
- CORS from `CLIENT_URL`
- **→ AC-27** (baseline connectivity)

### T-1.6 — Vite + React + Ant Design shell
- `client/` dev server on port 5173
- Placeholder `AppLayout` component
- **→ AC-21** (shell)

### T-1.7 — Dev workflow script
- `npm run dev` starts client and server concurrently
- **→ AC-32** (DX)

---

## Phase 2: Database and Seed

### T-2.1 — Prisma schema
- Models: `User`, `Ticket`, `Comment`
- Enums: `Role`, `Priority`, `Status`
- Relations per `spec.md`
- **→ AC-01**

### T-2.2 — Initial migration
- `npx prisma migrate dev` creates SQLite schema
- **→ AC-01, AC-30**

### T-2.3 — SQLite persistence setup
- `DATABASE_URL` points to local `dev.db` (gitignored)
- Document that data survives restart
- **→ AC-30**

### T-2.4 — Seed script
- ≥3 users (distinct roles), ≥5 tickets (all statuses), ≥1 ticket with comments
- Idempotent seed via `prisma db seed`
- **→ AC-01**

### T-2.5 — Repository layer scaffolding
- `userRepository`, `ticketRepository`, `commentRepository`
- Prisma calls live only in repositories
- **→ AC-01, AC-29**

---

## Phase 3: Backend Core API

### T-3.1 — Centralized error handling
- `AppError` class with status code
- `errorMiddleware` returns `{ error, details? }`
- No stack traces in production responses
- **→ AC-03, AC-06, AC-12, AC-27**

### T-3.2 — Zod validate middleware
- Parse `body`, `query`, `params` at API boundary
- **→ AC-03, AC-14, AC-32**

### T-3.3 — Users endpoint
- `userController` → `userService` → `userRepository`
- `GET /api/users`
- **→ AC-20**

### T-3.4 — Ticket validators (Zod)
- Schemas: create, update, list query, status, assign, comment
- Update schema **rejects** `status` field
- **→ AC-03, AC-12a**

### T-3.5 — Create ticket endpoint
- `POST /api/tickets` — default status `open`
- Controller → service → repository
- **→ AC-02, AC-03**

### T-3.6 — List tickets endpoint
- `GET /api/tickets` with `search`, `status`, `page`, `limit`
- Case-insensitive search on title/description
- Pagination + sort `createdAt` desc
- **→ AC-04, AC-16, AC-17, AC-18, AC-19**

### T-3.7 — Get ticket by ID
- `GET /api/tickets/:id` with comments (asc `createdAt`)
- **→ AC-05, AC-06**

### T-3.8 — Update ticket endpoint
- `PATCH /api/tickets/:id` — title, description, priority only
- Reject `status` in body with `400`
- **→ AC-07, AC-12a**

---

## Phase 4: Backend Workflow Endpoints

### T-4.1 — Status transition module
- `lib/statusTransitions.ts` with `ALLOWED` map and `canTransition()`
- Single source of truth for transition rules
- **→ AC-11, AC-12, AC-28**

### T-4.2 — Change status endpoint
- `PATCH /api/tickets/:id/status`
- Service calls `canTransition()` before repository write
- Invalid → `400`, status unchanged
- **→ AC-11, AC-12**

### T-4.3 — Reassign endpoint
- `PATCH /api/tickets/:id/assign`
- Accept valid user ID or `null`
- **→ AC-08, AC-09, AC-10**

### T-4.4 — Add comment endpoint
- `POST /api/tickets/:id/comments`
- Append-only
- **→ AC-13, AC-14, AC-15**

---

## Phase 5: Backend Integration Tests

### T-5.1 — Tickets integration tests
- Supertest: create, list, get, update, search, filter, pagination
- File: `tickets.integration.test.ts`
- **→ AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-16, AC-17, AC-18, AC-19, AC-29**

### T-5.2 — Status transition integration tests
- Supertest: **every** allowed transition (T-01–T-05)
- Supertest: **every** rejected transition (T-06–T-13)
- Test `status` on general PATCH rejected (T-14)
- Verify status unchanged after rejection via GET (T-15)
- File: `statusTransitions.integration.test.ts`
- **→ AC-11, AC-12, AC-12a, AC-28**

### T-5.3 — Comments integration tests
- File: `comments.integration.test.ts`
- **→ AC-13, AC-14, AC-15, AC-29**

### T-5.4 — Assign integration tests
- File: `assign.integration.test.ts`
- **→ AC-08, AC-09, AC-10, AC-29**

### T-5.5 — Persistence integration test
- Create data → stop/restart app instance → verify via GET
- File: `persistence.integration.test.ts`
- **→ AC-30**

---

## Phase 6: Frontend Foundation

### T-6.1 — API client and error parser
- Typed `fetch` wrappers per endpoint
- `parseApiError()` maps `{ error, details }` to user messages
- **→ AC-27**

### T-6.2 — User list and current-user selector
- `useUsers()` hook; `CurrentUserSelect` in `AppLayout`
- Persist selection in `localStorage`
- **→ AC-20, AC-21**

### T-6.3 — Reusable state components
- `LoadingSpinner`, `EmptyState`, `ErrorAlert`
- **→ AC-21, AC-24, AC-27**

### T-6.4 — React Router setup
- Routes: `/`, `/tickets/new`, `/tickets/:id`
- 404 page for unknown routes
- **→ AC-06, AC-21**

### T-6.5 — AppLayout component
- Header, navigation, current-user selector
- **→ AC-21**

---

## Phase 7: Frontend Ticket List

### T-7.1 — TicketTable component
- Ant Design `Table` with pagination
- Loading, empty, error states
- **→ AC-21**

### T-7.2 — Ticket list page
- Compose `TicketTable`; fetch on mount
- Row click → detail
- **→ AC-04, AC-21**

### T-7.3 — Search and status filter
- Debounced search input; status `Select` with "All"
- `StatusBadge`, `PriorityTag` components
- **→ AC-16, AC-18, AC-19, AC-21**

### T-7.4 — Empty and error states for list
- `Empty` when no tickets; `ErrorAlert` on API failure
- **→ AC-17, AC-21, AC-27**

---

## Phase 8: Frontend Create and Detail

### T-8.1 — TicketForm component (create)
- Accessible labels on all fields (`Form.Item label=`)
- Title, description, priority, assignee select
- **→ AC-22, AC-23**

### T-8.2 — Create ticket page
- Submit → `POST /api/tickets` with current user as `createdBy`
- Success notification + redirect to detail
- **→ AC-02, AC-22**

### T-8.3 — Create form error handling
- Display API `400` field errors on form
- **→ AC-03, AC-23**

### T-8.4 — Ticket detail page
- Display all fields; edit title/description/priority
- `CommentList` + loading/error states
- **→ AC-05, AC-07, AC-24**

### T-8.5 — Edit ticket on detail page
- `PATCH /api/tickets/:id` for field updates
- **→ AC-07, AC-24**

### T-8.6 — AssigneeSelect and reassignment
- `AssigneeSelect` component; save triggers assign endpoint
- Error notification on failure
- **→ AC-08, AC-09, AC-26**

### T-8.7 — StatusActions component
- Show only valid next statuses (mirror transition map for UX)
- On success: refetch ticket; on `400`: `message.error()` with server text, no optimistic update
- Hide actions for `closed` / `cancelled`
- **→ AC-11, AC-12, AC-25**

### T-8.8 — CommentForm and CommentList
- Add comment; list updates after success
- Accessible label on message field
- **→ AC-13, AC-24**

---

## Phase 9: Integration and Documentation

### T-9.1 — TypeScript audit
- Verify strict mode; remove or justify any `any`
- **→ AC-32**

### T-9.2 — Manual E2E verification
- Walk through all frontend flows; verify loading/empty/error states
- **→ AC-21–AC-27**

### T-9.3 — Secrets audit
- Confirm `.env` not tracked; no credentials in code or docs
- **→ AC-31**

### T-9.4 — README
- Setup, env, migrate, seed, dev, test commands
- Architecture overview (controller/service/repository)
- **→ AC-01, AC-30, AC-31**

### T-9.5 — Final test run
- `npm test` in `server/` — all green
- **→ AC-28, AC-29, AC-30**

### T-9.6 — Core sign-off
- All Phase 1–9 tasks complete
- All AC-01–AC-32 pass
- **Stretch work is now unblocked** (but not required)

---

## Task → AC Traceability Matrix

| Task | Acceptance Criteria |
|------|---------------------|
| T-1.1 | AC-32 |
| T-1.2 | AC-32 |
| T-1.3 | AC-31 |
| T-1.4 | AC-31 |
| T-1.5 | AC-27 |
| T-1.6 | AC-21 |
| T-1.7 | AC-32 |
| T-2.1 | AC-01 |
| T-2.2 | AC-01, AC-30 |
| T-2.3 | AC-30 |
| T-2.4 | AC-01 |
| T-2.5 | AC-01, AC-29 |
| T-3.1 | AC-03, AC-06, AC-12, AC-27 |
| T-3.2 | AC-03, AC-14, AC-32 |
| T-3.3 | AC-20 |
| T-3.4 | AC-03, AC-12a |
| T-3.5 | AC-02, AC-03 |
| T-3.6 | AC-04, AC-16, AC-17, AC-18, AC-19 |
| T-3.7 | AC-05, AC-06 |
| T-3.8 | AC-07, AC-12a |
| T-4.1 | AC-11, AC-12, AC-28 |
| T-4.2 | AC-11, AC-12 |
| T-4.3 | AC-08, AC-09, AC-10 |
| T-4.4 | AC-13, AC-14, AC-15 |
| T-5.1 | AC-02–07, AC-16–19, AC-29 |
| T-5.2 | AC-11, AC-12, AC-12a, AC-28 |
| T-5.3 | AC-13–15, AC-29 |
| T-5.4 | AC-08–10, AC-29 |
| T-5.5 | AC-30 |
| T-6.1 | AC-27 |
| T-6.2 | AC-20, AC-21 |
| T-6.3 | AC-21, AC-24, AC-27 |
| T-6.4 | AC-06, AC-21 |
| T-6.5 | AC-21 |
| T-7.1 | AC-21 |
| T-7.2 | AC-04, AC-21 |
| T-7.3 | AC-16, AC-18, AC-19, AC-21 |
| T-7.4 | AC-17, AC-21, AC-27 |
| T-8.1 | AC-22, AC-23 |
| T-8.2 | AC-02, AC-22 |
| T-8.3 | AC-03, AC-23 |
| T-8.4 | AC-05, AC-07, AC-24 |
| T-8.5 | AC-07, AC-24 |
| T-8.6 | AC-08, AC-09, AC-26 |
| T-8.7 | AC-11, AC-12, AC-25 |
| T-8.8 | AC-13, AC-24 |
| T-9.1 | AC-32 |
| T-9.2 | AC-21–27 |
| T-9.3 | AC-31 |
| T-9.4 | AC-01, AC-30, AC-31 |
| T-9.5 | AC-28, AC-29, AC-30 |
| T-9.6 | AC-01–32 (all) |

---

## Progress Tracker

Copy and update as you work:

```
Phase 1: [ ] T-1.1 [ ] T-1.2 [ ] T-1.3 [ ] T-1.4 [ ] T-1.5 [ ] T-1.6 [ ] T-1.7
Phase 2: [ ] T-2.1 [ ] T-2.2 [ ] T-2.3 [ ] T-2.4 [ ] T-2.5
Phase 3: [ ] T-3.1 [ ] T-3.2 [ ] T-3.3 [ ] T-3.4 [ ] T-3.5 [ ] T-3.6 [ ] T-3.7 [ ] T-3.8
Phase 4: [ ] T-4.1 [ ] T-4.2 [ ] T-4.3 [ ] T-4.4
Phase 5: [ ] T-5.1 [ ] T-5.2 [ ] T-5.3 [ ] T-5.4 [ ] T-5.5
Phase 6: [ ] T-6.1 [ ] T-6.2 [ ] T-6.3 [ ] T-6.4 [ ] T-6.5
Phase 7: [ ] T-7.1 [ ] T-7.2 [ ] T-7.3 [ ] T-7.4
Phase 8: [ ] T-8.1 [ ] T-8.2 [ ] T-8.3 [ ] T-8.4 [ ] T-8.5 [ ] T-8.6 [ ] T-8.7 [ ] T-8.8
Phase 9: [ ] T-9.1 [ ] T-9.2 [ ] T-9.3 [ ] T-9.4 [ ] T-9.5 [ ] T-9.6
```
