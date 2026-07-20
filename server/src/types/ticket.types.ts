export interface UserRef {
  id: number;
  name: string;
}

export interface CommentDto {
  id: number;
  message: string;
  createdBy: UserRef;
  createdAt: string;
}

export interface TicketSummaryDto {
  id: number;
  title: string;
  priority: string;
  status: string;
  assignedTo: UserRef | null;
  createdBy: UserRef;
  createdAt: string;
  updatedAt: string;
}

export interface TicketWithDescriptionDto extends TicketSummaryDto {
  description: string;
}

export interface TicketDetailDto extends TicketSummaryDto {
  description: string;
  comments: CommentDto[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
}

export interface PaginatedTickets {
  data: TicketSummaryDto[];
  meta: PaginationMeta;
}
