export type UserRole = 'agent' | 'admin' | 'customer';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export type TicketStatus =
  | 'open'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'cancelled';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'USER_NOT_FOUND'
  | 'INVALID_STATUS_TRANSITION'
  | 'TICKET_NOT_FOUND'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR'
  | string;

export interface UserRef {
  id: number;
  name: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Comment {
  id: number;
  message: string;
  createdBy: UserRef;
  createdAt: string;
}

export interface TicketSummary {
  id: number;
  title: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo: UserRef | null;
  createdBy: UserRef;
  createdAt: string;
  updatedAt: string;
}

export interface TicketWithDescription extends TicketSummary {
  description: string;
}

export interface TicketDetail extends TicketSummary {
  description: string;
  comments: Comment[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ApiResponse<T> {
  data: T;
}

export interface PaginatedTicketsResponse {
  data: TicketSummary[];
  meta: PaginationMeta;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: string;
  code: ApiErrorCode;
  details?: FieldError[];
}

export interface HealthStatus {
  status: 'ok';
}

export interface ListTicketsParams {
  search?: string;
  status?: TicketStatus;
  page?: number;
  limit?: number;
}

export interface CreateTicketPayload {
  title: string;
  description: string;
  priority: TicketPriority;
  createdBy: number;
  assignedTo?: number | null;
}

export interface UpdateTicketPayload {
  title?: string;
  description?: string;
  priority?: TicketPriority;
}

export interface ChangeTicketStatusPayload {
  status: TicketStatus;
}

export interface AssignTicketPayload {
  assignedTo: number | null;
}

export interface CreateCommentPayload {
  message: string;
  createdBy: number;
}
