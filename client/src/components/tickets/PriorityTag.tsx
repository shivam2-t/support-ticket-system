import { Tag } from 'antd';
import type { TicketPriority } from '@/types/api';
import { formatPriorityLabel } from '@/lib/format';

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: 'default',
  medium: 'blue',
  high: 'orange',
  critical: 'red',
};

interface PriorityTagProps {
  priority: TicketPriority;
}

export function PriorityTag({ priority }: PriorityTagProps) {
  return (
    <Tag color={PRIORITY_COLORS[priority]}>{formatPriorityLabel(priority)}</Tag>
  );
}
