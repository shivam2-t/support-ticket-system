import type {
  ApiResponse,
  AssignTicketPayload,
  ChangeTicketStatusPayload,
  Comment,
  CreateCommentPayload,
  CreateTicketPayload,
  ListTicketsParams,
  PaginatedTicketsResponse,
  TicketDetail,
  TicketWithDescription,
  UpdateTicketPayload,
} from '@/types/api';
import { apiClient } from './client';

export async function listTickets(
  params: ListTicketsParams = {},
): Promise<PaginatedTicketsResponse> {
  const response = await apiClient.get<PaginatedTicketsResponse>('/tickets', {
    params,
  });
  return response.data;
}

export async function createTicket(
  payload: CreateTicketPayload,
): Promise<ApiResponse<TicketWithDescription>> {
  const response = await apiClient.post<ApiResponse<TicketWithDescription>>(
    '/tickets',
    payload,
  );
  return response.data;
}

export async function getTicket(id: number): Promise<ApiResponse<TicketDetail>> {
  const response = await apiClient.get<ApiResponse<TicketDetail>>(`/tickets/${id}`);
  return response.data;
}

export async function updateTicket(
  id: number,
  payload: UpdateTicketPayload,
): Promise<ApiResponse<TicketWithDescription>> {
  const response = await apiClient.patch<ApiResponse<TicketWithDescription>>(
    `/tickets/${id}`,
    payload,
  );
  return response.data;
}

export async function changeTicketStatus(
  id: number,
  payload: ChangeTicketStatusPayload,
): Promise<ApiResponse<TicketWithDescription>> {
  const response = await apiClient.patch<ApiResponse<TicketWithDescription>>(
    `/tickets/${id}/status`,
    payload,
  );
  return response.data;
}

export async function assignTicket(
  id: number,
  payload: AssignTicketPayload,
): Promise<ApiResponse<TicketWithDescription>> {
  const response = await apiClient.patch<ApiResponse<TicketWithDescription>>(
    `/tickets/${id}/assign`,
    payload,
  );
  return response.data;
}

export async function createComment(
  ticketId: number,
  payload: CreateCommentPayload,
): Promise<ApiResponse<Comment>> {
  const response = await apiClient.post<ApiResponse<Comment>>(
    `/tickets/${ticketId}/comments`,
    payload,
  );
  return response.data;
}
