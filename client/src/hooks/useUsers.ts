import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage, listUsers } from '@/api';
import type { User } from '@/types/api';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await listUsers();
      setUsers(response.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  return { users, loading, error, reload: loadUsers };
}
