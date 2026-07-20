import { Alert, Button, Space } from 'antd';
import type { TicketStatus } from '@/types/api';
import { STATUS_ACTIONS } from '@/lib/statusTransitions';

interface StatusActionsProps {
  status: TicketStatus;
  submitting?: boolean;
  statusError?: string | null;
  onTransition: (targetStatus: TicketStatus) => Promise<void>;
}

export function StatusActions({
  status,
  submitting = false,
  statusError,
  onTransition,
}: StatusActionsProps) {
  const actions = STATUS_ACTIONS[status];

  if (actions.length === 0) {
    return null;
  }

  return (
    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
      {statusError ? (
        <Alert type="error" showIcon message={statusError} />
      ) : null}
      <Space wrap>
        {actions.map((action) => (
          <Button
            key={action.target}
            type={action.danger ? 'default' : 'primary'}
            danger={action.danger}
            loading={submitting}
            disabled={submitting}
            onClick={() => void onTransition(action.target)}
          >
            {action.label}
          </Button>
        ))}
      </Space>
    </Space>
  );
}
