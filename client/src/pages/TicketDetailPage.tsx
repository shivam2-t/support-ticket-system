import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Descriptions, Result, Space, Typography, message } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import axios from 'axios';
import { Link, useParams } from 'react-router-dom';
import {
  assignTicket,
  changeTicketStatus,
  createComment,
  getApiErrorCode,
  getApiErrorMessage,
  getTicket,
  updateTicket,
} from '@/api';
import {
  ErrorAlert,
  LoadingSpinner,
  PageHeader,
} from '@/components/common';
import { AssigneeSection } from '@/components/tickets/AssigneeSection';
import { CommentForm } from '@/components/tickets/CommentForm';
import { CommentList } from '@/components/tickets/CommentList';
import { PriorityTag } from '@/components/tickets/PriorityTag';
import { StatusActions } from '@/components/tickets/StatusActions';
import { StatusBadge } from '@/components/tickets/StatusBadge';
import { TicketEditForm } from '@/components/tickets/TicketEditForm';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useUsers } from '@/hooks/useUsers';
import type { CommentFormValues, TicketEditValues } from '@/lib/form';
import { formatDateTime } from '@/lib/format';
import type { TicketDetail, TicketStatus } from '@/types/api';

function isNotFoundError(error: unknown): boolean {
  if (getApiErrorCode(error) === 'TICKET_NOT_FOUND') {
    return true;
  }

  return axios.isAxiosError(error) && error.response?.status === 404;
}

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ticketId = Number(id);
  const isValidId = Number.isInteger(ticketId) && ticketId > 0;

  const { userId } = useCurrentUser();
  const { users, loading: usersLoading } = useUsers();

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isUpdating, setIsUpdating] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const isSubmitting =
    isUpdating || isAssigning || isChangingStatus || isPostingComment;

  const loadTicket = useCallback(async () => {
    if (!isValidId) {
      setNotFound(true);
      setTicket(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);

    try {
      const response = await getTicket(ticketId);
      setTicket(response.data);
    } catch (err) {
      if (isNotFoundError(err)) {
        setNotFound(true);
        setTicket(null);
      } else {
        setError(getApiErrorMessage(err));
        setTicket(null);
      }
    } finally {
      setLoading(false);
    }
  }, [isValidId, ticketId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  const handleUpdate = async (values: TicketEditValues) => {
    if (!ticket || isSubmitting) {
      return;
    }

    setIsUpdating(true);
    try {
      await updateTicket(ticket.id, values);
      message.success('Ticket updated');
      await loadTicket();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAssign = async (assignedTo: number | null) => {
    if (!ticket || isSubmitting) {
      return;
    }

    setIsAssigning(true);
    try {
      await assignTicket(ticket.id, { assignedTo });
      message.success('Assignee updated');
      await loadTicket();
    } catch (err) {
      message.error(getApiErrorMessage(err));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleStatusTransition = async (targetStatus: TicketStatus) => {
    if (!ticket || isSubmitting) {
      return;
    }

    setIsChangingStatus(true);
    setStatusError(null);

    try {
      await changeTicketStatus(ticket.id, { status: targetStatus });
      message.success('Status updated');
      await loadTicket();
    } catch (err) {
      const errorMessage = getApiErrorMessage(err);
      if (getApiErrorCode(err) === 'INVALID_STATUS_TRANSITION') {
        setStatusError(errorMessage);
      }
      message.error(errorMessage);
      await loadTicket();
    } finally {
      setIsChangingStatus(false);
    }
  };

  const handleCommentSubmit = async (values: CommentFormValues) => {
    if (!ticket || !userId || isSubmitting) {
      return;
    }

    setIsPostingComment(true);
    try {
      await createComment(ticket.id, {
        message: values.message,
        createdBy: userId,
      });
      message.success('Comment added');
      await loadTicket();
    } catch (err) {
      if (isNotFoundError(err)) {
        setNotFound(true);
        setTicket(null);
      }
      message.error(getApiErrorMessage(err));
    } finally {
      setIsPostingComment(false);
    }
  };

  if (!isValidId || notFound) {
    return (
      <Result
        status="404"
        title="Ticket not found"
        subTitle="The ticket you are looking for does not exist or was removed."
        extra={
          <Link to="/tickets">
            <Button type="primary">Back to Tickets</Button>
          </Link>
        }
      />
    );
  }

  if (loading && !ticket) {
    return <LoadingSpinner fullPage tip="Loading ticket..." />;
  }

  if (error && !ticket) {
    return (
      <>
        <PageHeader title="Ticket details" />
        <ErrorAlert message={error} onRetry={() => void loadTicket()} />
      </>
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <>
      <PageHeader
        title={
          <Space wrap>
            <span>{ticket.title}</span>
            <PriorityTag priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </Space>
        }
        subtitle={
          <Typography.Text type="secondary">
            Created by {ticket.createdBy.name} · {formatDateTime(ticket.createdAt)}
            {' · '}Updated {formatDateTime(ticket.updatedAt)}
          </Typography.Text>
        }
        extra={
          <Link to="/tickets">
            <Button icon={<ArrowLeftOutlined />}>Back to list</Button>
          </Link>
        }
      />

      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card title="Details">
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Ticket ID">{ticket.id}</Descriptions.Item>
            <Descriptions.Item label="Created by">
              {ticket.createdBy.name}
            </Descriptions.Item>
            <Descriptions.Item label="Assignee">
              {ticket.assignedTo?.name ?? 'Unassigned'}
            </Descriptions.Item>
            <Descriptions.Item label="Created">
              {formatDateTime(ticket.createdAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Last updated">
              {formatDateTime(ticket.updatedAt)}
            </Descriptions.Item>
          </Descriptions>
        </Card>

        <Card title="Edit ticket">
          <TicketEditForm
            ticket={ticket}
            submitting={isUpdating}
            onSubmit={handleUpdate}
          />
        </Card>

        <Card title="Assignee">
          <AssigneeSection
            ticket={ticket}
            users={users}
            usersLoading={usersLoading}
            submitting={isAssigning}
            onSave={handleAssign}
          />
        </Card>

        <Card title="Status">
          <StatusActions
            status={ticket.status}
            submitting={isChangingStatus}
            statusError={statusError}
            onTransition={handleStatusTransition}
          />
        </Card>

        <Card title="Comments">
          <CommentList comments={ticket.comments} />
          <div style={{ marginTop: '1.5rem' }}>
            <CommentForm
              submitting={isPostingComment}
              currentUserMissing={!userId}
              disabled={isSubmitting}
              onSubmit={handleCommentSubmit}
            />
          </div>
        </Card>
      </Space>
    </>
  );
}
