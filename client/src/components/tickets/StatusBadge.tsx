import { Tag } from 'antd';
import type { TicketStatus } from '@/types/api';
import { formatStatusLabel } from '@/lib/format';

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: 'blue',
  in_progress: 'processing',
  resolved: 'cyan',
  closed: 'default',
  cancelled: 'error',
};

interface StatusBadgeProps {
  status: TicketStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <Tag color={STATUS_COLORS[status]}>{formatStatusLabel(status)}</Tag>
  );
}
