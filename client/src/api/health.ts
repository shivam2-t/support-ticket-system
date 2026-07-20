import type { ApiResponse, HealthStatus } from '@/types/api';
import { apiClient } from './client';

export async function fetchHealth(): Promise<HealthStatus> {
  const response = await apiClient.get<ApiResponse<HealthStatus>>('/health');
  return response.data.data;
}
