import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getStoredCurrentUserId,
  setStoredCurrentUserId,
} from '@/lib/currentUser';

interface CurrentUserContextValue {
  userId: number | null;
  setUserId: (userId: number | null) => void;
}

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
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

  const value = useMemo(
    () => ({
      userId,
      setUserId,
    }),
    [userId, setUserId],
  );

  return (
    <CurrentUserContext.Provider value={value}>
      {children}
    </CurrentUserContext.Provider>
  );
}

export function useCurrentUser(): CurrentUserContextValue {
  const context = useContext(CurrentUserContext);

  if (!context) {
    throw new Error('useCurrentUser must be used within a CurrentUserProvider');
  }

  return context;
}
