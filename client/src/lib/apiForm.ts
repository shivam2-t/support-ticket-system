import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { getApiErrorDetails } from '@/api/errors';

export function applyApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  const details = getApiErrorDetails(error);
  if (!details?.length) {
    return false;
  }

  const allowed = new Set(fields);

  for (const detail of details) {
    const field = detail.field as Path<T>;
    if (allowed.has(field)) {
      setError(field, { type: 'server', message: detail.message });
    }
  }

  return true;
}
