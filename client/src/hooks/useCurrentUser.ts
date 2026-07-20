import { useCallback, useEffect, useState } from 'react';
import {
  getStoredCurrentUserId,
  setStoredCurrentUserId,
} from '@/lib/currentUser';

export function useCurrentUser() {
  const [userId, setUserIdState] = useState<number | null>(() =>
    getStoredCurrentUserId(),
  );

  const setUserId = useCallback((nextUserId: number | null) => {
    setStoredCurrentUserId(nextUserId);
    setUserIdState(nextUserId);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'currentUserId') {
        setUserIdState(getStoredCurrentUserId());
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return { userId, setUserId };
}
