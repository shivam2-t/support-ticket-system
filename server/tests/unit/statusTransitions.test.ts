import { TicketStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { canTransition } from '../../src/lib/statusTransitions.js';

describe('canTransition', () => {
  it('rejects open -> resolved', () => {
    expect(canTransition(TicketStatus.open, TicketStatus.resolved)).toBe(false);
  });

  it('allows open -> in_progress', () => {
    expect(canTransition(TicketStatus.open, TicketStatus.in_progress)).toBe(true);
  });

  it('rejects transitions to the same status', () => {
    expect(canTransition(TicketStatus.open, TicketStatus.open)).toBe(false);
  });
});
