const STORAGE_KEY = 'currentUserId';

function readStoredUserId(): number | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  const parsed = Number(stored);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function getStoredCurrentUserId(): number | null {
  return readStoredUserId();
}

export function setStoredCurrentUserId(userId: number | null): void {
  if (userId === null) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }

  localStorage.setItem(STORAGE_KEY, String(userId));
}
