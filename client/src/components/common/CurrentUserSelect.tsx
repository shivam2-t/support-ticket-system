import { Select } from 'antd';
import { useUsers } from '@/hooks/useUsers';

interface CurrentUserSelectProps {
  value: number | null;
  onChange: (userId: number | null) => void;
}

export function CurrentUserSelect({ value, onChange }: CurrentUserSelectProps) {
  const { users, loading } = useUsers();

  return (
    <Select
      allowClear
      placeholder="Select current user"
      value={value ?? undefined}
      onChange={(nextValue) => onChange(nextValue ?? null)}
      loading={loading}
      style={{ minWidth: 200 }}
      aria-label="Current user"
      options={users.map((user) => ({
        value: user.id,
        label: `${user.name} (${user.role})`,
      }))}
    />
  );
}
