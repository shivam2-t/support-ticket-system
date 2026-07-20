import { TicketStatus } from '@prisma/client';

/**
 * Support ticket lifecycle transitions.
 *
 * Tickets move forward through resolution (open → in_progress → resolved → closed)
 * or may be cancelled while still active (open/in_progress → cancelled).
 * Terminal states (closed, cancelled) cannot change status.
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<
  TicketStatus,
  readonly TicketStatus[]
> = {
  open: [TicketStatus.in_progress, TicketStatus.cancelled],
  in_progress: [TicketStatus.resolved, TicketStatus.cancelled],
  resolved: [TicketStatus.closed],
  closed: [],
  cancelled: [],
};

export function canTransition(
  from: TicketStatus,
  to: TicketStatus,
): boolean {
  if (from === to) {
    return false;
  }

  const allowed = ALLOWED_STATUS_TRANSITIONS[from];
  if (!allowed) {
    return false;
  }

  return allowed.includes(to);
}

export function getValidNextStatuses(from: TicketStatus): TicketStatus[] {
  return [...ALLOWED_STATUS_TRANSITIONS[from]];
}
