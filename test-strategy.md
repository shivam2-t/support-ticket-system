# Test Strategy — Support Ticket Management System

> Testing approach for Core implementation. Tools: **Vitest** (runner), **Supertest** (HTTP integration).

---

## 1. Goals

| Goal | How verified |
|------|--------------|
| API contract matches `api-contract.md` | Supertest integration tests |
| Every status transition tested | Table-driven transition suite |
| Invalid transitions rejected; status unchanged | GET assertion after each `400` |
| Zod validates all write operations | Validation failure tests per endpoint |
| Persistence across restart | Dedicated persistence test |
| Layer separation | Services testable; repos isolated; HTTP tests hit full stack |
| No secrets in tests | Fixture data only; test DB file gitignored |

---

## 2. Test Pyramid

```
                    ┌─────────────┐
                    │  Manual E2E │  (smoke — Phase 9 checklist)
                    └──────┬──────┘
               ┌───────────┴───────────┐
               │  Integration (Supertest) │  ← Primary focus
               └───────────┬───────────┘
          ┌────────────────┴────────────────┐
          │  Unit (canTransition, Zod schemas) │
          └─────────────────────────────────┘
```

**Core requirement:** Integration tests use Supertest against the real Express app (`app.ts`), not mocked controllers.

---

## 3. Test Environment

| Setting | Value |
|---------|-------|
| Runner | Vitest |
| HTTP client | Supertest |
| Database | `file:./test.db` (separate from `dev.db`) |
| Env | `DATABASE_URL` overridden in test setup |
| Reset strategy | `beforeEach`: migrate fresh or truncate tables |

### Setup pattern

```typescript
// tests/setup.ts
beforeEach(async () => {
  await resetDatabase();
  await seedTestFixtures(); // minimal users + tickets per test needs
});

afterAll(async () => {
  await prisma.$disconnect();
});
```

### App export

`server/src/app.ts` exports Express app without `listen()` — Supertest attaches directly.

---

## 4. Test File Structure

```
server/
├── src/
│   └── app.ts
└── tests/
    ├── setup.ts
    ├── helpers/
    │   ├── db.ts              # reset, seed fixtures
    │   └── factories.ts       # createTicket(), createUser()
    ├── unit/
    │   ├── statusTransitions.test.ts
    │   └── ticket.schemas.test.ts
    └── integration/
        ├── health.integration.test.ts
        ├── users.integration.test.ts
        ├── tickets.integration.test.ts
        ├── statusTransitions.integration.test.ts
        ├── assign.integration.test.ts
        ├── comments.integration.test.ts
        └── persistence.integration.test.ts
```

---

## 5. Unit Tests

### 5.1 `statusTransitions.test.ts`

Pure function tests — no database.

| Test | Input | Expected |
|------|-------|----------|
| Allowed T-01 | `open` → `in_progress` | `true` |
| Allowed T-02 | `in_progress` → `resolved` | `true` |
| Allowed T-03 | `resolved` → `closed` | `true` |
| Allowed T-04 | `open` → `cancelled` | `true` |
| Allowed T-05 | `in_progress` → `cancelled` | `true` |
| Rejected T-06 | `open` → `closed` | `false` |
| Rejected T-07 | `open` → `resolved` | `false` |
| Rejected T-08 | `in_progress` → `open` | `false` |
| Rejected T-09 | `resolved` → `in_progress` | `false` |
| Rejected T-10 | `resolved` → `cancelled` | `false` |
| Rejected T-11 | `closed` → `open` | `false` |
| Rejected T-12 | `cancelled` → `open` | `false` |
| Rejected T-13 | `open` → `open` | `false` |
| `getValidNextStatuses('open')` | — | `['in_progress', 'cancelled']` |
| `getValidNextStatuses('closed')` | — | `[]` |

### 5.2 `ticket.schemas.test.ts` (recommended)

- Update schema rejects `status` key
- Create schema requires all mandatory fields
- Empty title fails

---

## 6. Integration Tests (Supertest)

### 6.1 `health.integration.test.ts`

| Test | Method | URL | Expect |
|------|--------|-----|--------|
| Health check | GET | `/api/health` | `200`, `{ data: { status: 'ok' } }` |

**AC:** — (infrastructure)

---

### 6.2 `users.integration.test.ts`

| Test | Method | URL | Expect |
|------|--------|-----|--------|
| List users | GET | `/api/users` | `200`, array with `id`, `name`, `email`, `role` |

**AC:** AC-20

---

### 6.3 `tickets.integration.test.ts`

| # | Test | Method | URL / Body | Expect |
|---|------|--------|------------|--------|
| 1 | Create ticket success | POST | `/api/tickets` valid body | `201`, `status: open` |
| 2 | Create missing title | POST | no title | `400`, `VALIDATION_ERROR` |
| 3 | Create invalid priority | POST | bad priority | `400` |
| 4 | Create invalid createdBy | POST | user 9999 | `400`, `USER_NOT_FOUND` |
| 5 | List tickets | GET | `/api/tickets` | `200`, paginated `data` + `meta` |
| 6 | List with search | GET | `?search=login` | `200`, filtered results |
| 7 | Search no results | GET | `?search=zzzznotfound` | `200`, `data: []` |
| 8 | Filter by status | GET | `?status=open` | `200`, all `open` |
| 9 | Combined search + filter | GET | `?search=x&status=open` | `200`, both criteria |
| 10 | Invalid status filter | GET | `?status=invalid` | `400` |
| 11 | Get ticket detail | GET | `/api/tickets/:id` | `200`, includes comments |
| 12 | Get not found | GET | `/api/tickets/99999` | `404`, `TICKET_NOT_FOUND` |
| 13 | Update fields | PATCH | `/api/tickets/:id` | `200`, fields updated |
| 14 | Update empty body | PATCH | `{}` | `400` |
| 15 | Update with status field | PATCH | `{ status: 'closed' }` | `400`, status unchanged |

**AC:** AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-12a, AC-16–AC-19, AC-29

---

### 6.4 `statusTransitions.integration.test.ts` ⭐ Critical

Table-driven tests. Each test:
1. Seed ticket in `fromStatus`
2. `PATCH /api/tickets/:id/status` with `{ status: toStatus }`
3. Assert status code
4. `GET /api/tickets/:id` — confirm final status

#### Allowed transitions (expect `200`)

| ID | From | To | AC |
|----|------|-----|-----|
| T-01 | `open` | `in_progress` | AC-11 |
| T-02 | `in_progress` | `resolved` | AC-11 |
| T-03 | `resolved` | `closed` | AC-11 |
| T-04 | `open` | `cancelled` | AC-11 |
| T-05 | `in_progress` | `cancelled` | AC-11 |

#### Rejected transitions (expect `400` + status unchanged)

| ID | From | To | AC |
|----|------|-----|-----|
| T-06 | `open` | `closed` | AC-12 |
| T-07 | `open` | `resolved` | AC-12 |
| T-08 | `in_progress` | `open` | AC-12 |
| T-09 | `resolved` | `in_progress` | AC-12 |
| T-10 | `resolved` | `cancelled` | AC-12 |
| T-11 | `closed` | `open` | AC-12 |
| T-12 | `cancelled` | `open` | AC-12 |
| T-13 | `open` | `open` | AC-12 |

#### Additional

| ID | Test | Expect | AC |
|----|------|--------|-----|
| T-14 | PATCH general update with `status` | `400`, `VALIDATION_ERROR` | AC-12a |
| T-15 | After T-06 rejection, GET ticket | status still `open` | AC-12, AC-28 |

#### Invalid-transition response assertion

```typescript
expect(res.status).toBe(400);
expect(res.body.code).toBe('INVALID_STATUS_TRANSITION');
expect(res.body.error).toMatch(/cannot transition/i);

const after = await request(app).get(`/api/tickets/${id}`);
expect(after.body.data.status).toBe(originalStatus);
```

**AC:** AC-11, AC-12, AC-12a, AC-28

---

### 6.5 `assign.integration.test.ts`

| # | Test | Expect | AC |
|---|------|--------|-----|
| 1 | Reassign to valid user | `200`, assignee updated | AC-08 |
| 2 | Unassign (`null`) | `200`, `assignedTo: null` | AC-09 |
| 3 | Invalid user ID | `400`, `USER_NOT_FOUND` | AC-10 |
| 4 | Ticket not found | `404` | AC-06 |

**AC:** AC-08, AC-09, AC-10, AC-29

---

### 6.6 `comments.integration.test.ts`

| # | Test | Expect | AC |
|---|------|--------|-----|
| 1 | Add comment success | `201`, persisted | AC-13 |
| 2 | Empty message | `400`, `VALIDATION_ERROR` | AC-14 |
| 3 | Ticket not found | `404` | AC-15 |
| 4 | Comment appears on GET detail | `200`, comments array | AC-13, AC-24 |

**AC:** AC-13, AC-14, AC-15, AC-29

---

### 6.7 `persistence.integration.test.ts`

| # | Test | Steps | AC |
|---|------|-------|-----|
| 1 | Data survives restart | Create ticket + comment → disconnect Prisma / recreate app → GET ticket | AC-30 |

**Implementation options:**
- Write to `test.db`, close connections, re-init app, query
- Or: verify row exists in DB file via Prisma after simulated restart

**AC:** AC-30

---

## 7. Traceability: Tests → Acceptance Criteria

| AC | Test file(s) |
|----|--------------|
| AC-02 | tickets.integration |
| AC-03 | tickets.integration |
| AC-04 | tickets.integration |
| AC-05 | tickets.integration |
| AC-06 | tickets.integration, assign, comments |
| AC-07 | tickets.integration |
| AC-08 | assign.integration |
| AC-09 | assign.integration |
| AC-10 | assign.integration |
| AC-11 | statusTransitions.integration |
| AC-12 | statusTransitions.integration |
| AC-12a | statusTransitions.integration, tickets.integration |
| AC-13 | comments.integration |
| AC-14 | comments.integration |
| AC-15 | comments.integration |
| AC-16–19 | tickets.integration |
| AC-20 | users.integration |
| AC-21–27 | Manual E2E (Phase 9) |
| AC-28 | statusTransitions.integration |
| AC-29 | tickets, assign, comments integration |
| AC-30 | persistence.integration |
| AC-31 | Manual repo audit |
| AC-32 | `tsc --noEmit` in CI/local |

---

## 8. Running Tests

```bash
# From server/
npm test                  # run all Vitest suites
npm run test:integration  # integration only (optional script)
npm run test:unit         # unit only (optional script)
```

**CI/local gate:** All tests green before marking backend tasks complete.

---

## 9. What Is Not Tested (Core)

| Item | Reason |
|------|--------|
| Frontend components | Out of Core automated scope; manual E2E |
| Authentication | Out of scope |
| Load/performance | Assessment scale; not required |
| CORS headers | Manual smoke test sufficient |

---

## 10. Test Data Fixtures

### Minimal users (per test DB reset)

| id | name | role |
|----|------|------|
| 1 | Alice Agent | agent |
| 2 | Bob Admin | admin |
| 3 | Carol Customer | customer |

### Factory helpers

```typescript
createTicket(overrides?: Partial<TicketInput>): Promise<Ticket>
createTicketInStatus(status: Status): Promise<Ticket>
```

Used by transition tests to avoid duplicating seed logic.

---

## 11. Definition of Test Done

- [ ] All unit tests pass
- [ ] All Supertest integration tests pass
- [ ] Every allowed transition (T-01–T-05) has a passing test
- [ ] Every rejected transition (T-06–T-13) returns `400` with unchanged status
- [ ] T-14 and T-15 covered
- [ ] Persistence test passes
- [ ] No real secrets or production DB URLs in test config
- [ ] `test.db` gitignored
