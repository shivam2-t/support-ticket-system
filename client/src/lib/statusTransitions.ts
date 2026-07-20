import type { TicketStatus } from '@/types/api';

/**
 * UX mirror of backend status transitions in server/src/lib/statusTransitions.ts.
 * Backend remains the source of truth for enforcement.
 */
export const STATUS_ACTIONS: Record<
  TicketStatus,
  Array<{ label: string; target: TicketStatus; danger?: boolean }>
> = {
  open: [
    { label: 'Start Progress', target: 'in_progress' },
    { label: 'Cancel Ticket', target: 'cancelled', danger: true },
  ],
  in_progress: [
    { label: 'Resolve', target: 'resolved' },
    { label: 'Cancel Ticket', target: 'cancelled', danger: true },
  ],
  resolved: [{ label: 'Close', target: 'closed' }],
  closed: [],
  cancelled: [],
};
