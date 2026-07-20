import type { ApiResponse, User } from '@/types/api';
import { apiClient } from './client';

export async function listUsers(): Promise<ApiResponse<User[]>> {
  const response = await apiClient.get<ApiResponse<User[]>>('/users');
  return response.data;
}
