import axios, { type AxiosError } from 'axios';
import type { ApiErrorBody } from '@/types/api';

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.error === 'string' && typeof candidate.code === 'string'
  );
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorBody>;

    if (isApiErrorBody(axiosError.response?.data)) {
      return axiosError.response.data.error;
    }

    if (axiosError.code === 'ERR_NETWORK') {
      return 'Unable to connect to the server. Please try again.';
    }

    if (axiosError.message) {
      return axiosError.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred';
}

export function getApiErrorDetails(error: unknown): ApiErrorBody['details'] {
  if (!axios.isAxiosError(error)) {
    return undefined;
  }

  const data = error.response?.data;
  if (isApiErrorBody(data) && data.details && data.details.length > 0) {
    return data.details;
  }

  return undefined;
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined;
  }

  const data = error.response?.data;
  return isApiErrorBody(data) ? data.code : undefined;
}
