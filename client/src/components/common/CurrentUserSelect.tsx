import { Select } from 'antd';
import { useUsers } from '@/hooks/useUsers';

interface CurrentUserSelectProps {
  value: number | null;
  onChange: (userId: number | null) => void;
}

export function CurrentUserSelect({ value, onChange }: CurrentUserSelectProps) {
  const { users, loading, error } = useUsers();

  return (
    <Select
      allowClear
      placeholder={error ? 'Failed to load users' : 'Select current user'}
      status={error ? 'error' : undefined}
      value={value ?? undefined}
      onChange={(nextValue) => onChange(nextValue ?? null)}
      loading={loading}
      disabled={Boolean(error)}
      style={{ minWidth: 200, flexShrink: 0 }}
      aria-label="Current user"
      options={users.map((user) => ({
        value: user.id,
        label: `${user.name} (${user.role})`,
      }))}
    />
  );
}
