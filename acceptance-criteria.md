# Acceptance Criteria — Support Ticket Management System

Testable **Given / When / Then** criteria for the assessment deliverable. Task traceability lives in `tool-specific/cursor-workflow/acceptance-criteria.md`.

---

## Traceability Index

| AC | Summary |
|----|---------|
| AC-01 | Seed data |
| AC-02 | Create ticket success |
| AC-03 | Create validation failure |
| AC-04 | List tickets |
| AC-05 | View ticket detail |
| AC-06 | Ticket not found |
| AC-07 | Update ticket fields |
| AC-08 | Reassign success |
| AC-09 | Unassign |
| AC-10 | Reassign invalid user |
| AC-11 | Allowed status transitions |
| AC-12 | Rejected status transitions |
| AC-12a | Status blocked on general PATCH |
| AC-13 | Add comment success |
| AC-14 | Comment validation failure |
| AC-15 | Comment ticket not found |
| AC-16 | Keyword search |
| AC-17 | Search no results |
| AC-18 | Filter by status |
| AC-19 | Combined search and filter |
| AC-20 | List users |
| AC-21 | Frontend ticket list |
| AC-22 | Frontend create ticket |
| AC-23 | Frontend create validation errors |
| AC-24 | Frontend detail and comments |
| AC-25 | Frontend status change |
| AC-26 | Frontend reassignment |
| AC-27 | Frontend network/server errors |
| AC-28 | Backend transition integration tests |
| AC-29 | Backend CRUD integration tests |
| AC-30 | Persistence after restart |
| AC-31 | No secrets in repository |
| AC-32 | TypeScript strict, no unjustified `any` |

Full criterion text: `tool-specific/cursor-workflow/acceptance-criteria.md`.

---

## Definition of Done

- [ ] AC-01 through AC-32 verified (see linked file for details)
- [ ] `npm test` passes in `server/`
- [ ] README documents setup, migrate, seed, and test commands
- [ ] Status transitions enforced by the backend service layer
- [ ] Frontend list and detail pages handle loading, empty, and error states
- [ ] No secrets committed
