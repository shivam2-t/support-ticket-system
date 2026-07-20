import { Button, Input, Select, Space } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { TicketStatus } from '@/types/api';
import { formatStatusLabel } from '@/lib/format';

const STATUS_OPTIONS: TicketStatus[] = [
  'open',
  'in_progress',
  'resolved',
  'closed',
  'cancelled',
];

export interface TicketFiltersProps {
  search: string;
  status?: TicketStatus;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: TicketStatus | undefined) => void;
  onClear: () => void;
  disabled?: boolean;
}

export function TicketFilters({
  search,
  status,
  onSearchChange,
  onStatusChange,
  onClear,
  disabled = false,
}: TicketFiltersProps) {
  const hasActiveFilters = search.trim().length > 0 || status !== undefined;

  return (
    <Space wrap style={{ marginBottom: '1rem', width: '100%' }}>
      <Input
        allowClear
        placeholder="Search by title or description"
        prefix={<SearchOutlined />}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        disabled={disabled}
        style={{ minWidth: 220, flex: 1 }}
        aria-label="Search tickets"
      />
      <Select
        allowClear
        placeholder="All statuses"
        value={status}
        onChange={(value) => onStatusChange(value)}
        disabled={disabled}
        style={{ minWidth: 180 }}
        aria-label="Filter by status"
        options={STATUS_OPTIONS.map((option) => ({
          value: option,
          label: formatStatusLabel(option),
        }))}
      />
      <Button onClick={onClear} disabled={disabled || !hasActiveFilters}>
        Clear filters
      </Button>
    </Space>
  );
}
