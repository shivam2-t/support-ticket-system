# UI Flow — Support Ticket Management System

> Frontend page flows, navigation, and component interactions. Stack: React, TypeScript, Vite, Ant Design.

---

## 1. Application Shell

```
┌─────────────────────────────────────────────────────────────────┐
│  AppLayout                                                       │
│  ┌──────────────┐  Support Tickets          [Current User ▼]    │
│  │ Logo / Title │                              Alice Agent      │
│  └──────────────┘                                                │
├─────────────────────────────────────────────────────────────────┤
│  <Outlet /> — page content                                       │
└─────────────────────────────────────────────────────────────────┘
```

**Current user selector**
- Dropdown populated from `GET /api/users`
- Selection stored in `localStorage` (`currentUserId`)
- Used as `createdBy` on create ticket and add comment
- Required before create/comment actions (prompt if unset)

---

## 2. Route Map

| Route | Page | Primary API calls |
|-------|------|-------------------|
| `/` | `TicketListPage` | `GET /api/tickets` |
| `/tickets/new` | `CreateTicketPage` | `GET /api/users`, `POST /api/tickets` |
| `/tickets/:id` | `TicketDetailPage` | `GET /api/tickets/:id`, `PATCH`, status, assign, comments |
| `*` | `NotFoundPage` | — |

---

## 3. Ticket List Flow (`/`)

### 3.1 Wireframe

```
┌─────────────────────────────────────────────────────────────────┐
│  Tickets                                    [+ Create Ticket]     │
├─────────────────────────────────────────────────────────────────┤
│  Search: [_______________]    Status: [All statuses ▼]            │
├─────────────────────────────────────────────────────────────────┤
│  │ Title          │ Priority │ Status      │ Assignee │ Created │
│  │ Login issue    │ HIGH     │ Open        │ Alice    │ Jul 20  │
│  │ Billing Q      │ MEDIUM   │ In Progress │ Alice    │ Jul 19  │
│  ...pagination...                                                │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 User flow

```mermaid
flowchart TD
    A[Land on /] --> B{Loading?}
    B -->|Yes| C[Show Spin]
    B -->|No| D{API error?}
    D -->|Yes| E[Show ErrorAlert + Retry]
    D -->|No| F{Tickets empty?}
    F -->|Yes, no filters| G[Show Empty + Create CTA]
    F -->|Yes, with filters| H[Show Empty — no matches]
    F -->|No| I[Render TicketTable]
    I --> J[Click row]
    J --> K[Navigate to /tickets/:id]
    I --> L[Click Create]
    L --> M[Navigate to /tickets/new]
    I --> N[Type in search — debounced 300ms]
    N --> O[GET /api/tickets?search=...]
    I --> P[Change status filter]
    P --> Q[GET /api/tickets?status=...]
```

### 3.3 Components

| Component | States |
|-----------|--------|
| `TicketListPage` | loading, error, success |
| `TicketTable` | data rows, pagination |
| `SearchInput` | controlled input, debounced onChange |
| `StatusFilter` | Select: All + 5 statuses |
| `StatusBadge` | color per status |
| `PriorityTag` | color per priority |
| `EmptyState` | no tickets / no search results |
| `ErrorAlert` | API failure with retry |
| `LoadingSpinner` | initial load |

### 3.4 API interaction

```
GET /api/tickets?search={q}&status={s}&page={p}&limit=20
→ 200: render table + pagination meta
→ 400: show validation error (invalid status param)
→ 500/network: ErrorAlert
```

---

## 4. Create Ticket Flow (`/tickets/new`)

### 4.1 Wireframe

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back to list          Create Ticket                          │
├─────────────────────────────────────────────────────────────────┤
│  Title *        [________________________________]              │
│  Description *  [________________________________]              │
│                 [________________________________]              │
│  Priority *     [Medium ▼]                                      │
│  Assignee       [Unassigned ▼]   (optional)                     │
│                                                                  │
│                              [Cancel]  [Create Ticket]          │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 User flow

```mermaid
flowchart TD
    A[Open /tickets/new] --> B[Load users for assignee dropdown]
    B --> C[Render TicketForm]
    C --> D[User fills form]
    D --> E[Click Create]
    E --> F{Client validation}
    F -->|Fail| G[Show field errors]
    F -->|Pass| H[POST /api/tickets]
    H --> I{Response}
    I -->|201| J[message.success + navigate to /tickets/:id]
    I -->|400| K[Map details[] to form fields]
    I -->|Network/500| L[message.error]
    C --> M[Click Cancel]
    M --> N[Navigate to /]
```

### 4.3 Accessibility

- Every `Form.Item` has `label` and `name`
- Required fields marked with `rules={[{ required: true }]}`
- Submit button disabled while submitting (`loading` prop)

### 4.4 API interaction

```
POST /api/tickets
Body: { title, description, priority, createdBy: currentUserId, assignedTo? }
→ 201: redirect to detail
→ 400 VALIDATION_ERROR: field errors on form
→ 400 USER_NOT_FOUND: error on createdBy/assignedTo field
```

---

## 5. Ticket Detail Flow (`/tickets/:id`)

### 5.1 Wireframe

```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back to list                                                  │
├─────────────────────────────────────────────────────────────────┤
│  Login issue                    [HIGH] [OPEN]                    │
│  Created by Carol · Jul 20, 2026 · Updated Jul 20, 2026       │
├─────────────────────────────────────────────────────────────────┤
│  Description                                                     │
│  Cannot log in with correct credentials.          [Edit]         │
├─────────────────────────────────────────────────────────────────┤
│  Assignee: [Alice Agent ▼]  [Save]                              │
├─────────────────────────────────────────────────────────────────┤
│  Status:  [Start Progress]  [Cancel Ticket]   ← valid only      │
├─────────────────────────────────────────────────────────────────┤
│  Comments                                                        │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Alice · Jul 20 6:30 AM                                   │    │
│  │ Investigating now.                                       │    │
│  └─────────────────────────────────────────────────────────┘    │
│  Add comment: [________________________________] [Post]          │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Load flow

```mermaid
flowchart TD
    A[Open /tickets/:id] --> B[GET /api/tickets/:id]
    B --> C{Response}
    C -->|200| D[Render detail]
    C -->|404| E[Show Not Found + link to list]
    C -->|Error| F[ErrorAlert + Retry]
```

### 5.3 Edit ticket fields

1. User clicks **Edit** on description section (or inline edit for title/priority)
2. `PATCH /api/tickets/:id` with changed fields
3. Success → `message.success`, refresh local state
4. `400` → show field errors
5. `404` → navigate to not found

### 5.4 Reassign flow

1. User changes `AssigneeSelect` and clicks **Save**
2. `PATCH /api/tickets/:id/assign` with `{ assignedTo: id | null }`
3. Success → update displayed assignee
4. `400 USER_NOT_FOUND` → `message.error`
5. `404` → not found state

### 5.5 Status change flow

```mermaid
flowchart TD
    A[Render StatusActions] --> B{Ticket status}
    B -->|open| C[Show: Start Progress, Cancel]
    B -->|in_progress| D[Show: Resolve, Cancel]
    B -->|resolved| E[Show: Close]
    B -->|closed/cancelled| F[Hide all status buttons]
    C --> G[User clicks action]
    G --> H[PATCH /api/tickets/:id/status]
    H --> I{Response}
    I -->|200| J[Update local status + message.success]
    I -->|400 INVALID_STATUS_TRANSITION| K[message.error with server text]
    K --> L[Refetch ticket — no optimistic update]
    I -->|404| M[Not found state]
```

**StatusActions rules (UX mirror of backend):**

| Current status | Buttons shown |
|----------------|---------------|
| `open` | "Start Progress" → `in_progress`, "Cancel" → `cancelled` |
| `in_progress` | "Resolve" → `resolved`, "Cancel" → `cancelled` |
| `resolved` | "Close" → `closed` |
| `closed` | *(none)* |
| `cancelled` | *(none)* |

### 5.6 Add comment flow

1. User types in `CommentForm` (labeled "Comment" or "Add comment")
2. Submit → `POST /api/tickets/:id/comments` with `{ message, createdBy: currentUserId }`
3. `201` → append comment to list (or refetch ticket)
4. `400` → show field error on message
5. `404` → not found state

### 5.7 Component map

| Section | Components |
|---------|------------|
| Header | `StatusBadge`, `PriorityTag`, metadata text |
| Description | `TicketEditForm` or inline edit |
| Assignee | `AssigneeSelect`, save button |
| Status | `StatusActions` |
| Comments | `CommentList`, `CommentForm` |
| States | `LoadingSpinner`, `ErrorAlert`, `EmptyState` (no comments) |

---

## 6. Global Error Handling

| Scenario | UI behavior |
|----------|-------------|
| Network failure | `message.error("Unable to connect to server")` |
| `500 INTERNAL_ERROR` | `message.error("Something went wrong. Please try again.")` |
| `400 VALIDATION_ERROR` | Field errors on forms; `message.error` on non-form actions |
| `400 INVALID_STATUS_TRANSITION` | `message.error(error)` + refetch ticket |
| `404 TICKET_NOT_FOUND` | Dedicated not-found view |

**Rule:** Never render raw `Error.stack` or JSON blobs to the user.

---

## 7. Navigation Diagram

```mermaid
flowchart LR
    List["/ Ticket List"]
    Create["/tickets/new"]
    Detail["/tickets/:id"]
    NotFound["404"]

    List -->|Create button| Create
    List -->|Row click| Detail
    Create -->|Cancel| List
    Create -->|Success| Detail
    Detail -->|Back| List
    Detail -->|404| NotFound
    List -->|Unknown route| NotFound
```

---

## 8. API Client Layer

```
client/src/api/
├── client.ts          # fetch wrapper, base URL, JSON parse
├── errors.ts          # parseApiError(response)
├── users.ts           # listUsers()
├── tickets.ts         # list, get, create, update, changeStatus, assign
└── comments.ts        # addComment()
```

Each function:
- Returns typed `data` on success
- Throws `ApiError` with `message`, `code`, `details` on failure

---

## 9. Loading / Empty / Error Matrix

| View | Loading | Empty | Error |
|------|---------|-------|-------|
| Ticket list | Full-page Spin | "No tickets yet" + CTA | ErrorAlert + Retry |
| Ticket detail | Full-page Spin | N/A | ErrorAlert / 404 page |
| Comments section | Inline Spin | "No comments yet" | Inline ErrorAlert |
| User selector | Disabled until loaded | "No users" | Toast error |
| Create form submit | Button loading | N/A | Field errors / toast |

---

## 10. Out of Scope (UI)

- Login / logout screens
- Role-based menu visibility
- Real-time comment updates
- Ticket delete
- Bulk actions
- Mobile-specific layouts (desktop-first demo is sufficient)
