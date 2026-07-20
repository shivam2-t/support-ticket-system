# Cursor Rules and Instructions — Support Ticket Management System

> **Mandatory rules for AI-assisted implementation in this repository.** Apply on every prompt and code change.

---

## 1. Before You Write Code

1. Read `project-context.md` for scope and boundaries.
2. Check `tasks.md` for the current task and its linked acceptance criteria.
3. Verify the task is **Core** — do not implement Stretch features until T-9.6 (Core sign-off) is complete.
4. Follow `spec.md` for API contracts, architecture, and validation rules.

---

## 2. Scope Rules

### Core Only (Until Sign-Off)

Implement only what is defined in `spec.md` § Core and tracked in `tasks.md` Phases 1–9.

### Blocked Until Core Complete

Do **not** implement:

- Authentication, sessions, RBAC
- Email, attachments, WebSockets, audit logs
- Ticket/comment delete
- Filter by priority or assignee
- Comment search, OpenAPI, optimistic UI, frontend RTL tests

If a user request conflicts with Core scope, implement the Core-minimum version and note what was deferred.

---

## 3. TypeScript Rules

| Rule | Requirement |
|------|-------------|
| Strict mode | `"strict": true` in both `client/tsconfig.json` and `server/tsconfig.json` |
| No `any` | Do not use `any`. Use proper types, generics, or `unknown` with narrowing |
| Justified `any` | If unavoidable, add `// justified: <reason>` on the same line |
| No `@ts-ignore` | Fix the type error; do not suppress without explicit user approval |
| Shared types | Mirror API types in `client/src/types/`; keep in sync with Zod schemas |

---

## 4. Backend Architecture Rules

### 4.1 Layer Separation (Mandatory)

```
Controller → Service → Repository → Prisma
```

| Layer | File pattern | Allowed |
|-------|--------------|---------|
| Controller | `*Controller.ts` | Parse req, call service, set res.status().json() |
| Service | `*Service.ts` | Business logic, call repositories, throw AppError |
| Repository | `*Repository.ts` | Prisma queries only |

**Violations to reject:**

- Prisma calls in controllers or route files
- Business logic (transition checks, validation beyond Zod) in repositories
- HTTP (`req`/`res`) in services or repositories

### 4.2 Zod at API Boundaries

- Every write endpoint validates `body` with a Zod schema before the controller calls the service.
- Query params for list endpoints validated with Zod.
- Validation middleware returns `400` with `{ error, details }` on failure.
- `PATCH /api/tickets/:id` schema must **strip or reject** the `status` field.

### 4.3 Centralized Error Handling

- Use `AppError` (or equivalent) with `statusCode` and `message`.
- Single `errorMiddleware` at the end of the Express middleware chain.
- Never send stack traces in API responses.
- Controllers do not catch errors silently — let middleware handle them.

### 4.4 Status Transitions — Backend Only

- All transition logic in `server/src/lib/statusTransitions.ts`.
- `ticketService.changeStatus()` must call `canTransition(from, to)` before writing.
- Reject invalid transitions with `400`; never update status on rejection.
- Do not duplicate authoritative transition logic in the frontend — the frontend may mirror the map for UX only.
- Status changes go through `PATCH /api/tickets/:id/status` only.

---

## 5. Frontend Rules

### 5.1 Reusable Components

- Extract shared UI into `client/src/components/`.
- Pages (`client/src/pages/`) compose components; do not duplicate table/form markup.
- Minimum reusable set: see `spec.md` §6.2.

### 5.2 Loading, Empty, and Error States (Mandatory)

Every view that fetches data must handle all three:

| State | Implementation |
|-------|----------------|
| Loading | `Spin` or skeleton while fetching |
| Empty | `Empty` component when list has zero items |
| Error | `ErrorAlert` or `message.error()` with user-friendly text |

**Never** show a blank screen during load or on failure.

### 5.3 Accessible Form Labels

- Every input has a visible label.
- Use Ant Design `Form.Item` with `label` prop, or explicit `<label htmlFor="...">`.
- Do not rely on placeholder text as the only label.
- Associate validation errors with fields.

### 5.4 Rejected Status Transition Handling

When `PATCH /api/tickets/:id/status` returns `400`:

1. Show `message.error()` with the API `error` string.
2. Do **not** optimistically update local status state.
3. Refetch the ticket to sync UI with server.
4. Keep the user on the detail page.

Show only valid next-status actions (from transition map). Hide actions for `closed` and `cancelled`.

### 5.5 Error Handling

- Parse API errors via shared `parseApiError()` utility.
- Never display raw stack traces or `Error.toString()` to users.
- Handle network failures with a clear "unable to connect" message.

---

## 6. Testing Rules

### 6.1 Required Test Stack

- **Vitest** — test runner
- **Supertest** — HTTP integration tests against Express app

### 6.2 Status Transition Tests (Mandatory)

File: `statusTransitions.integration.test.ts`

Must include **every** test in the matrix from `spec.md` §7.2:

- T-01 through T-05: allowed transitions → `200`
- T-06 through T-13: rejected transitions → `400`, status unchanged
- T-14: `status` on general PATCH → `400`
- T-15: GET after rejection confirms no change

Use table-driven tests where possible.

### 6.3 Integration Over Mocking

- Status transition tests must hit real HTTP routes (Supertest), not mocked services.
- Use a separate test database; reset between tests.

### 6.4 When to Add Tests

- Add or update tests in the same change as any behavior change.
- Do not mark a task complete if its linked acceptance criteria lack test coverage.

---

## 7. Secrets and Security Rules

| Rule | Detail |
|------|--------|
| No secrets in source | Never hardcode API keys, tokens, passwords, or connection strings |
| No secrets in prompts | Do not paste real `.env` values into AI chat or workflow files |
| No secrets in git | `.env` and `*.db` must be gitignored |
| `.env.example` only | Safe placeholders; document required variables |
| No credentials in tests | Use test fixtures, not production values |

If a secret is accidentally committed, flag it immediately and recommend rotation.

---

## 8. Implementation Workflow

### Per-Task Checklist

When implementing a task from `tasks.md`:

- [ ] Task ID and linked AC noted in commit/PR description
- [ ] Code follows controller/service/repository separation
- [ ] Zod validation on any new write endpoint
- [ ] Error middleware handles new error paths
- [ ] Frontend: loading, empty, error states if UI changed
- [ ] Tests added/updated for behavior changes
- [ ] No `any` without justification
- [ ] No secrets introduced
- [ ] No Stretch scope creep

### Order of Work

1. Backend schema and repositories before services
2. Services before controllers
3. Controllers before frontend API client
4. Integration tests before marking backend tasks done
5. Frontend after API contract is stable

---

## 9. Code Style

- Follow existing patterns in the repository (naming, folder structure, formatting).
- Prefer minimal, focused diffs — no unrelated refactors.
- No new dependencies unless necessary; justify in commit message.
- Comments only for non-obvious business logic (e.g. why a transition is blocked).

---

## 10. Prompting Guidelines (For Humans Using Cursor)

When asking the AI to implement:

```
Context: tool-specific/cursor-workflow/
Task: T-X.X from tasks.md
Acceptance: AC-XX from acceptance-criteria.md
Do not: implement Stretch features or authentication
```

Good prompt example:

> Implement T-4.2 (change status endpoint). Follow cursor-rules-or-instructions.md. Verify against AC-11, AC-12. Add Supertest coverage per T-5.2.

Bad prompt example:

> Add JWT auth and WebSocket notifications. *(Violates scope)*

---

## 11. Definition of Done (AI Self-Check)

Before marking work complete, verify:

- [ ] Linked tasks and AC from `tasks.md` / `acceptance-criteria.md` pass
- [ ] TypeScript strict; no unjustified `any`
- [ ] Controller / service / repository separation maintained
- [ ] Zod on API boundaries; centralized error middleware
- [ ] Status transitions enforced only on backend
- [ ] Reusable React components; accessible labels
- [ ] Loading, empty, error states on all data views
- [ ] Every status transition has an integration test
- [ ] No secrets in code, prompts, or commits
- [ ] Core complete before any Stretch work

---

## 12. File Reference

| Need | Read |
|------|------|
| What and why | `project-context.md` |
| API, architecture, validation | `spec.md` |
| What to build next | `tasks.md` |
| How to verify | `acceptance-criteria.md` |
| How to implement | This file |
