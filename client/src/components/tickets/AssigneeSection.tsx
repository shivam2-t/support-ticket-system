import { Button, Select, Space } from 'antd';
import { useEffect, useState } from 'react';
import type { TicketDetail, User } from '@/types/api';

interface AssigneeSectionProps {
  ticket: TicketDetail;
  users: User[];
  usersLoading?: boolean;
  submitting?: boolean;
  onSave: (assignedTo: number | null) => Promise<void>;
}

export function AssigneeSection({
  ticket,
  users,
  usersLoading = false,
  submitting = false,
  onSave,
}: AssigneeSectionProps) {
  const [assignedTo, setAssignedTo] = useState<number | null>(
    ticket.assignedTo?.id ?? null,
  );

  useEffect(() => {
    setAssignedTo(ticket.assignedTo?.id ?? null);
  }, [ticket.assignedTo?.id]);

  const hasChanges = assignedTo !== (ticket.assignedTo?.id ?? null);

  return (
    <Space wrap>
      <Select
        allowClear
        placeholder="Unassigned"
        value={assignedTo ?? undefined}
        onChange={(value) => setAssignedTo(value ?? null)}
        loading={usersLoading}
        disabled={submitting}
        style={{ minWidth: 220 }}
        aria-label="Assignee"
        options={users.map((user) => ({
          value: user.id,
          label: user.name,
        }))}
      />
      <Button
        type="primary"
        onClick={() => void onSave(assignedTo)}
        loading={submitting}
        disabled={!hasChanges || submitting}
      >
        Save assignee
      </Button>
    </Space>
  );
}
