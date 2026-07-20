# API Contract — Support Ticket Management System

> REST API specification. Base URL: `http://localhost:5000/api` (from `VITE_API_BASE_URL`).

## Conventions

### Success envelope
```json
{ "data": <payload> }
```

### Error envelope (all error responses)
```json
{
  "error": "Human-readable message",
  "code": "ERROR_CODE",
  "details": [
    { "field": "fieldName", "message": "Field-specific message" }
  ]
}
```

`details` is omitted when empty. `code` is always present on errors.

### Common error codes

| Code | HTTP | When |
|------|------|------|
| `VALIDATION_ERROR` | 400 | Zod or param validation failure |
| `USER_NOT_FOUND` | 400 | `createdBy` or `assignedTo` references missing user |
| `INVALID_STATUS_TRANSITION` | 400 | Status change violates transition rules |
| `TICKET_NOT_FOUND` | 404 | Ticket ID does not exist |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

### Date format
All timestamps: ISO 8601 UTC strings.

### Shared types

```typescript
type UserRef = { id: number; name: string };
type User = { id: number; name: string; email: string; role: string };

type TicketSummary = {
  id: number;
  title: string;
  priority: string;
  status: string;
  assignedTo: UserRef | null;
  createdBy: UserRef;
  createdAt: string;
  updatedAt: string;
};

type TicketDetail = TicketSummary & {
  description: string;
  comments: Comment[];
};

type Comment = {
  id: number;
  message: string;
  createdBy: UserRef;
  createdAt: string;
};

type PaginationMeta = { page: number; limit: number; total: number };
```

---

## 1. Health Check

### `GET /api/health`

Smoke check for server availability.

#### Request
- **Body:** none
- **Query:** none

#### Successful response — `200 OK`
```json
{
  "data": { "status": "ok" }
}
```

#### Validation errors
N/A

#### Not-found errors
N/A

#### Invalid-transition errors
N/A

---

## 2. List Users

### `GET /api/users`

Returns all seeded users for UI selectors.

#### Request
- **Body:** none
- **Query:** none

#### Successful response — `200 OK`
```json
{
  "data": [
    {
      "id": 1,
      "name": "Alice Agent",
      "email": "alice@example.com",
      "role": "agent"
    }
  ]
}
```

#### Validation errors
N/A

#### Not-found errors
N/A

#### Invalid-transition errors
N/A

---

## 3. List Tickets

### `GET /api/tickets`

Paginated ticket list with optional search and status filter.

#### Request
- **Body:** none
- **Query:**

| Param | Type | Required | Default | Rules |
|-------|------|----------|---------|-------|
| `search` | string | No | — | Max 100 chars; empty string ignored |
| `status` | enum | No | — | `open`, `in_progress`, `resolved`, `closed`, `cancelled` |
| `page` | number | No | `1` | Positive integer |
| `limit` | number | No | `20` | 1–100 |

**Example:** `GET /api/tickets?search=login&status=open&page=1&limit=20`

#### Successful response — `200 OK`
```json
{
  "data": [
    {
      "id": 1,
      "title": "Login issue",
      "priority": "high",
      "status": "open",
      "assignedTo": { "id": 1, "name": "Alice Agent" },
      "createdBy": { "id": 3, "name": "Carol Customer" },
      "createdAt": "2026-07-20T06:00:00.000Z",
      "updatedAt": "2026-07-20T06:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

Sorted by `createdAt` descending.

#### Validation errors — `400 Bad Request`
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "status", "message": "Invalid enum value" },
    { "field": "page", "message": "Expected positive integer" }
  ]
}
```

#### Not-found errors
N/A (empty list returns `200` with `data: []`)

#### Invalid-transition errors
N/A

---

## 4. Create Ticket

### `POST /api/tickets`

Creates a ticket with status `open`.

#### Request body
```json
{
  "title": "Cannot reset password",
  "description": "User reports password reset email not arriving.",
  "priority": "high",
  "createdBy": 3,
  "assignedTo": 1
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `title` | string | Yes | 1–200 chars, trimmed, non-empty |
| `description` | string | Yes | 1–5000 chars, trimmed |
| `priority` | enum | Yes | `low`, `medium`, `high`, `critical` |
| `createdBy` | number | Yes | Must reference existing user |
| `assignedTo` | number \| null | No | Must reference existing user if provided; omit or `null` for unassigned |

`status` must **not** be in body (rejected if present via strict schema).

#### Successful response — `201 Created`
```json
{
  "data": {
    "id": 6,
    "title": "Cannot reset password",
    "description": "User reports password reset email not arriving.",
    "priority": "high",
    "status": "open",
    "assignedTo": { "id": 1, "name": "Alice Agent" },
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T07:00:00.000Z",
    "updatedAt": "2026-07-20T07:00:00.000Z"
  }
}
```

#### Validation errors — `400 Bad Request`

**Missing/invalid fields:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "title", "message": "Title is required" },
    { "field": "priority", "message": "Invalid enum value" }
  ]
}
```

**Unknown field (e.g. `status`):**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "status", "message": "Unrecognized key" }
  ]
}
```

**User not found:**
```json
{
  "error": "User not found",
  "code": "USER_NOT_FOUND",
  "details": [
    { "field": "createdBy", "message": "No user with id 999" }
  ]
}
```

#### Not-found errors
N/A

#### Invalid-transition errors
N/A (status always defaults to `open`)

---

## 5. Get Ticket by ID

### `GET /api/tickets/:id`

Returns ticket detail with comments (ascending `createdAt`).

#### Request
- **Params:** `id` — positive integer
- **Body:** none

#### Successful response — `200 OK`
```json
{
  "data": {
    "id": 1,
    "title": "Login issue",
    "description": "Cannot log in with correct credentials.",
    "priority": "high",
    "status": "open",
    "assignedTo": { "id": 1, "name": "Alice Agent" },
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T06:00:00.000Z",
    "updatedAt": "2026-07-20T06:00:00.000Z",
    "comments": [
      {
        "id": 1,
        "message": "Investigating now.",
        "createdBy": { "id": 1, "name": "Alice Agent" },
        "createdAt": "2026-07-20T06:30:00.000Z"
      }
    ]
  }
}
```

#### Validation errors — `400 Bad Request`
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "id", "message": "Expected positive integer" }
  ]
}
```

#### Not-found errors — `404 Not Found`
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND"
}
```

#### Invalid-transition errors
N/A

---

## 6. Update Ticket

### `PATCH /api/tickets/:id`

Updates `title`, `description`, and/or `priority`. **Does not change status.**

#### Request
- **Params:** `id` — positive integer
- **Body** (at least one field required):

```json
{
  "title": "Updated title",
  "description": "Updated description",
  "priority": "medium"
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `title` | string | No* | 1–200 chars if provided |
| `description` | string | No* | 1–5000 chars if provided |
| `priority` | enum | No* | Valid priority enum |
| `status` | — | **Forbidden** | Must not appear in body |

\* At least one of `title`, `description`, `priority` must be present.

#### Successful response — `200 OK`
```json
{
  "data": {
    "id": 1,
    "title": "Updated title",
    "description": "Updated description",
    "priority": "medium",
    "status": "open",
    "assignedTo": { "id": 1, "name": "Alice Agent" },
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T06:00:00.000Z",
    "updatedAt": "2026-07-20T08:00:00.000Z"
  }
}
```

#### Validation errors — `400 Bad Request`

**Empty body:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "body", "message": "At least one field required" }
  ]
}
```

**`status` in body (forbidden):**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "status", "message": "Status cannot be updated on this endpoint. Use PATCH /api/tickets/:id/status" }
  ]
}
```

**Invalid field values:** same `VALIDATION_ERROR` shape with field details.

#### Not-found errors — `404 Not Found`
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND"
}
```

#### Invalid-transition errors
N/A (status not accepted on this endpoint)

---

## 7. Change Ticket Status

### `PATCH /api/tickets/:id/status`

Changes ticket status per transition rules. **Backend-only authority.**

#### Request
- **Params:** `id` — positive integer
- **Body:**

```json
{
  "status": "in_progress"
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `status` | enum | Yes | Target status: `open`, `in_progress`, `resolved`, `closed`, `cancelled` |

#### Successful response — `200 OK`

Allowed transitions only:

| From | To |
|------|-----|
| `open` | `in_progress` |
| `in_progress` | `resolved` |
| `resolved` | `closed` |
| `open` | `cancelled` |
| `in_progress` | `cancelled` |

```json
{
  "data": {
    "id": 1,
    "title": "Login issue",
    "description": "Cannot log in with correct credentials.",
    "priority": "high",
    "status": "in_progress",
    "assignedTo": { "id": 1, "name": "Alice Agent" },
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T06:00:00.000Z",
    "updatedAt": "2026-07-20T09:00:00.000Z"
  }
}
```

#### Validation errors — `400 Bad Request`

**Invalid enum / missing status:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "status", "message": "Required" }
  ]
}
```

**Malformed `:id`:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "id", "message": "Expected positive integer" }
  ]
}
```

#### Not-found errors — `404 Not Found`
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND"
}
```

#### Invalid-transition errors — `400 Bad Request`
```json
{
  "error": "Cannot transition from open to closed",
  "code": "INVALID_STATUS_TRANSITION",
  "details": [
    { "field": "status", "message": "Transition from open to closed is not allowed" }
  ]
}
```

**Rules:**
- Ticket status in database is **unchanged** on rejection.
- Applies to all disallowed pairs (e.g. `open`→`resolved`, `closed`→`open`, same-status no-op).
- Enforced by `canTransition()` in `lib/statusTransitions.ts` before write.

---

## 8. Reassign Ticket

### `PATCH /api/tickets/:id/assign`

Changes ticket assignee.

#### Request
- **Params:** `id` — positive integer
- **Body:**

```json
{
  "assignedTo": 2
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `assignedTo` | number \| null | Yes | Existing user ID, or `null` to unassign |

#### Successful response — `200 OK`
```json
{
  "data": {
    "id": 1,
    "title": "Login issue",
    "description": "Cannot log in with correct credentials.",
    "priority": "high",
    "status": "open",
    "assignedTo": { "id": 2, "name": "Bob Admin" },
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T06:00:00.000Z",
    "updatedAt": "2026-07-20T09:30:00.000Z"
  }
}
```

**Unassign (`assignedTo: null`):**
```json
{
  "data": {
    "id": 1,
    "assignedTo": null,
    "...": "..."
  }
}
```

#### Validation errors — `400 Bad Request`

**Missing `assignedTo` key:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "assignedTo", "message": "Required" }
  ]
}
```

**Invalid user ID:**
```json
{
  "error": "User not found",
  "code": "USER_NOT_FOUND",
  "details": [
    { "field": "assignedTo", "message": "No user with id 999" }
  ]
}
```

#### Not-found errors — `404 Not Found`
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND"
}
```

#### Invalid-transition errors
N/A

---

## 9. Add Comment

### `POST /api/tickets/:ticketId/comments`

Appends a comment to a ticket.

#### Request
- **Params:** `ticketId` — positive integer
- **Body:**

```json
{
  "message": "Customer confirmed the issue is resolved.",
  "createdBy": 3
}
```

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `message` | string | Yes | 1–2000 chars, trimmed, non-empty |
| `createdBy` | number | Yes | Must reference existing user |

#### Successful response — `201 Created`
```json
{
  "data": {
    "id": 2,
    "message": "Customer confirmed the issue is resolved.",
    "createdBy": { "id": 3, "name": "Carol Customer" },
    "createdAt": "2026-07-20T10:00:00.000Z"
  }
}
```

#### Validation errors — `400 Bad Request`

**Empty message:**
```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    { "field": "message", "message": "Message is required" }
  ]
}
```

**User not found:**
```json
{
  "error": "User not found",
  "code": "USER_NOT_FOUND",
  "details": [
    { "field": "createdBy", "message": "No user with id 999" }
  ]
}
```

#### Not-found errors — `404 Not Found`
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND"
}
```

#### Invalid-transition errors
N/A

---

## 10. Endpoint Summary

| Method | URL | Write op | Invalid transition |
|--------|-----|----------|-------------------|
| GET | `/api/health` | No | — |
| GET | `/api/users` | No | — |
| GET | `/api/tickets` | No | — |
| POST | `/api/tickets` | Yes (Zod) | — |
| GET | `/api/tickets/:id` | No | — |
| PATCH | `/api/tickets/:id` | Yes (Zod) | — (status forbidden) |
| PATCH | `/api/tickets/:id/status` | Yes (Zod) | **Yes** |
| PATCH | `/api/tickets/:id/assign` | Yes (Zod) | — |
| POST | `/api/tickets/:ticketId/comments` | Yes (Zod) | — |

---

## 11. Route → Layer Mapping

| Route file | Controller | Service | Repository |
|------------|------------|---------|------------|
| `health.routes.ts` | `healthController.check` | — | — |
| `user.routes.ts` | `userController.list` | `userService.list` | `userRepository.findAll` |
| `ticket.routes.ts` | `ticketController.*` | `ticketService.*` | `ticketRepository.*` |
| `comment.routes.ts` | `commentController.create` | `commentService.create` | `commentRepository.create` |

Status transitions: `ticketController.changeStatus` → `ticketService.changeStatus` → `canTransition()` → `ticketRepository.updateStatus`.
