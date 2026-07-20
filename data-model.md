# Data Model — Support Ticket Management System

> Prisma schema design for SQLite. See `design-notes.md` for ambiguity resolutions.

---

## 1. Entity Relationship Diagram

```
┌──────────────┐         creates          ┌──────────────┐
│     User     │─────────────────────────►│    Ticket    │
│              │         assigned         │              │
│  id          │◄─────────────────────────│  id          │
│  name        │                          │  title       │
│  email       │                          │  description │
│  role        │         creates          │  priority    │
│              │──────────────────┐       │  status      │
└──────────────┘                  │       │  assignedTo  │──┐
       ▲                          │       │  createdBy   │  │
       │                          ▼       │  createdAt   │  │
       │                   ┌──────────────┤  updatedAt   │  │
       │                   │   Comment    │              │  │
       └───────────────────│              │◄─────────────┘  │
              createdBy   │  id          │                 │
                          │  ticketId    │─────────────────┘
                          │  message     │   (FK, nullable assignedTo)
                          │  createdBy   │
                          │  createdAt   │
                          └──────────────┘
```

---

## 2. Enums

### Role
| Value | Description |
|-------|-------------|
| `agent` | Support agent (informational) |
| `admin` | Administrator (informational) |
| `customer` | Ticket creator (informational) |

### Priority
| Value | Description |
|-------|-------------|
| `low` | Low priority |
| `medium` | Medium priority (default on create if unspecified — optional) |
| `high` | High priority |
| `critical` | Critical priority |

### Status
| Value | Description |
|-------|-------------|
| `open` | New ticket |
| `in_progress` | Being worked on |
| `resolved` | Fix applied, awaiting close |
| `closed` | Terminal — completed |
| `cancelled` | Terminal — cancelled |

---

## 3. Prisma Schema (Design)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

enum Role {
  agent
  admin
  customer
}

enum Priority {
  low
  medium
  high
  critical
}

enum Status {
  open
  in_progress
  resolved
  closed
  cancelled
}

model User {
  id        Int       @id @default(autoincrement())
  name      String
  email     String    @unique
  role      Role

  ticketsCreated  Ticket[]  @relation("TicketCreator")
  ticketsAssigned Ticket[]  @relation("TicketAssignee")
  comments        Comment[]

  createdAt DateTime  @default(now())
}

model Ticket {
  id          Int       @id @default(autoincrement())
  title       String
  description String
  priority    Priority
  status      Status    @default(open)

  assignedToId Int?
  assignedTo   User?    @relation("TicketAssignee", fields: [assignedToId], references: [id])

  createdById  Int
  createdBy    User     @relation("TicketCreator", fields: [createdById], references: [id])

  comments     Comment[]

  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@index([status])
  @@index([createdAt])
}

model Comment {
  id        Int      @id @default(autoincrement())
  message   String

  ticketId  Int
  ticket    Ticket   @relation(fields: [ticketId], references: [id])

  createdById Int
  createdBy   User   @relation(fields: [createdById], references: [id])

  createdAt DateTime @default(now())

  @@index([ticketId])
}
```

---

## 4. Field Specifications

### User

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | Int | PK, auto-increment | |
| `name` | String | Required, 1–100 chars | Display name |
| `email` | String | Required, unique, valid email format | Seeded |
| `role` | Role | Required | Not enforced without auth |
| `createdAt` | DateTime | Auto | Seed metadata |

### Ticket

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | Int | PK, auto-increment | |
| `title` | String | Required, 1–200 chars | Searchable |
| `description` | String | Required, 1–5000 chars | Searchable |
| `priority` | Priority | Required | |
| `status` | Status | Default `open` | Changed only via status endpoint |
| `assignedToId` | Int? | FK → User, nullable | Null = unassigned |
| `createdById` | Int | FK → User, required | |
| `createdAt` | DateTime | Auto | Sort key for list |
| `updatedAt` | DateTime | Auto-updated | |

### Comment

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | Int | PK, auto-increment | |
| `message` | String | Required, 1–2000 chars | Append-only |
| `ticketId` | Int | FK → Ticket, required | |
| `createdById` | Int | FK → User, required | |
| `createdAt` | DateTime | Auto | Ascending order on detail |

---

## 5. Indexes

| Index | Purpose |
|-------|---------|
| `Ticket.status` | Status filter queries |
| `Ticket.createdAt` | List sort (newest first) |
| `Comment.ticketId` | Load comments for ticket detail |
| `User.email` (unique) | Prevent duplicate seed users |

---

## 6. Status Transition Rules (Data Layer)

Transitions are **not** stored in the database. Enforced in `lib/statusTransitions.ts` at the service layer before `Ticket.status` is updated.

| From | Allowed to |
|------|------------|
| `open` | `in_progress`, `cancelled` |
| `in_progress` | `resolved`, `cancelled` |
| `resolved` | `closed` |
| `closed` | *(none)* |
| `cancelled` | *(none)* |

---

## 7. Seed Data Design

### Users (minimum 3)

| name | email | role |
|------|-------|------|
| Alice Agent | alice@example.com | agent |
| Bob Admin | bob@example.com | admin |
| Carol Customer | carol@example.com | customer |

### Tickets (minimum 5 — one per status)

| title | status | priority | assignedTo | createdBy |
|-------|--------|----------|------------|-----------|
| Login issue | open | high | Alice | Carol |
| Billing question | in_progress | medium | Alice | Carol |
| Feature request | resolved | low | Bob | Carol |
| Duplicate account | closed | low | Bob | Carol |
| Spam report | cancelled | low | null | Carol |

### Comments

- At least 2 comments on "Login issue" ticket from Alice and Carol.

**Seed strategy:** Use `prisma.$transaction` with upsert on `email` for users; create tickets/comments if not present (check by title or use fixed IDs in seed).

---

## 8. API Type Mapping

Types returned in JSON (see `api-contract.md`):

```typescript
type UserRef = { id: number; name: string; email?: string; role?: Role };

type TicketSummary = {
  id: number;
  title: string;
  priority: Priority;
  status: Status;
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
```

---

## 9. Persistence Guarantees

| Operation | Persisted to SQLite |
|-----------|---------------------|
| `POST /api/tickets` | New Ticket row |
| `PATCH /api/tickets/:id` | Updated Ticket fields |
| `PATCH /api/tickets/:id/status` | Updated `status`, `updatedAt` |
| `PATCH /api/tickets/:id/assign` | Updated `assignedToId`, `updatedAt` |
| `POST /api/tickets/:id/comments` | New Comment row |
| `prisma db seed` | Users + sample Tickets/Comments |

Data survives server restart because Prisma writes to `dev.db` on disk.

---

## 10. Out of Scope (Data Model)

- Soft delete (`deletedAt`)
- Ticket history / audit table
- Attachments
- User passwords / auth tokens
