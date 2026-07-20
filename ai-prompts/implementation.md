Implement:

POST /api/tickets/:id/comments

Validate:
- ticket exists
- creator exists
- message is required
- message is trimmed
- whitespace-only messages are rejected
- reasonable maximum message length is enforced

Return the created comment with creator information.
Use the existing error-handling conventions.