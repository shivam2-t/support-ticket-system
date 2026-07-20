# Project Context — Support Ticket Management System

> **Purpose:** Persistent context for Cursor and other AI-assisted workflows. Read this file first before implementing any task.

## What We Are Building

A full-stack **Support Ticket Management System** for an AI capability exercise. Users create and manage support tickets through a strict lifecycle, add comments, search by keyword, and filter by status. Data persists in SQLite.

**Authentication is out of Core scope.** The UI uses a seeded user selector to simulate the current actor.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, TypeScript (strict), Vite, Ant Design |
| Backend | Node.js, Express, TypeScript (strict) |
| Database | SQLite with Prisma ORM |
| Validation | Zod at API boundaries |
| Testing | Vitest, Supertest |

## Repository Layout

```
support-ticket-system/
├── client/                         # React frontend
├── server/                         # Express backend
│   ├── prisma/                     # schema, migrations, seed
│   └── src/
│       ├── controllers/            # HTTP handlers only
│       ├── services/               # business logic
│       ├── repositories/           # Prisma data access
│       ├── validators/             # Zod schemas
│       ├── middleware/             # error handler, validate
│       └── lib/                    # statusTransitions, prisma client
├── tool-specific/cursor-workflow/  # THIS FOLDER — workflow context
├── requirements-analysis.md        # Detailed requirements (reference)
├── implementation-plan.md        # Milestone plan (reference)
└── .env.example                    # Safe placeholders only
```

## Core Entities

### User
`id`, `name`, `email`, `role` (`agent` | `admin` | `customer`)

### Ticket
`id`, `title`, `description`, `priority`, `status`, `assignedTo`, `createdBy`, `createdAt`, `updatedAt`

- **Priority:** `low`, `medium`, `high`, `critical`
- **Status:** `open`, `in_progress`, `resolved`, `closed`, `cancelled`

### Comment
`id`, `ticketId`, `message`, `createdBy`, `createdAt`

## Status Transition Rules (Backend-Enforced Only)

| From | To |
|------|-----|
| `open` | `in_progress` |
| `in_progress` | `resolved` |
| `resolved` | `closed` |
| `open` | `cancelled` |
| `in_progress` | `cancelled` |

**All other transitions must be rejected with `400`.** The backend is the single source of truth. The frontend may mirror the map for UX but must never rely on client-side checks alone.

## Core Scope (In)

- Create, list, view, update tickets
- Reassign tickets
- Add comments (append-only)
- Search by keyword (`title`, `description`)
- Filter by status
- Backend Zod validation on all write endpoints
- Meaningful frontend error handling
- SQLite persistence across application restart
- Seed users and tickets
- Supertest integration tests for **every** allowed and representative invalid status transition

## Out of Scope (Do Not Implement Until Core Is Complete)

- Authentication and authorization
- Role-based access control
- Email notifications, attachments, WebSockets
- Ticket/comment delete, audit log, reporting
- Filter by priority or assignee (Stretch)
- Comment search inclusion (Stretch)
- OpenAPI/Swagger (Stretch)
- Frontend automated component tests (Stretch)

See `spec.md` § Out of Scope for the full list.

## Key Engineering Decisions

1. **Layered backend:** controller → service → repository (no Prisma in controllers)
2. **Status changes:** dedicated `PATCH /api/tickets/:id/status` endpoint only; `PATCH /api/tickets/:id` rejects `status` field
3. **Centralized transitions:** `lib/statusTransitions.ts` with `canTransition(from, to)`
4. **Centralized errors:** Express error middleware returns consistent `{ error, details? }` JSON
5. **No secrets in repo:** `.env` gitignored; `.env.example` has placeholders only
6. **TypeScript strict mode** in both packages; avoid `any` unless justified with a comment

## Workflow Documents (This Folder)

| File | Role |
|------|------|
| `project-context.md` | This file — orientation and boundaries |
| `spec.md` | Authoritative functional and technical specification |
| `tasks.md` | Implementation tasks with AC traceability |
| `acceptance-criteria.md` | Testable Given/When/Then criteria |
| `cursor-rules-or-instructions.md` | Mandatory rules for AI-assisted implementation |

## Environment Variables

From `.env.example` (copy to `.env` locally — never commit `.env`):

| Variable | Purpose |
|----------|---------|
| `PORT` | Backend port (5000) |
| `DATABASE_URL` | SQLite file path |
| `CLIENT_URL` | CORS origin |
| `VITE_API_BASE_URL` | Frontend API base URL |

## Definition of Done (Core)

- [ ] All tasks in `tasks.md` marked complete
- [ ] All acceptance criteria AC-01 through AC-32 pass
- [ ] `npm test` passes in `server/`
- [ ] README documents setup, migrate, seed, and test commands
- [ ] No secrets in source control, prompts, or committed files
- [ ] No Stretch features implemented before Core sign-off

## How to Use These Files

1. Read `project-context.md` (this file) for scope and boundaries.
2. Implement from `tasks.md` in order; do not skip ahead to Stretch work.
3. Verify each task against linked acceptance criteria in `acceptance-criteria.md`.
4. Follow all rules in `cursor-rules-or-instructions.md` without exception.
