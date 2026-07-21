import { useState } from 'react';
import { Button, Card, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import type { UseFormSetError } from 'react-hook-form';
import { createTicket, getApiErrorMessage } from '@/api';
import { ErrorAlert, LoadingSpinner, PageHeader } from '@/components/common';
import { TicketForm } from '@/components/tickets/TicketForm';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useUsers } from '@/hooks/useUsers';
import { applyApiFieldErrors } from '@/lib/apiForm';
import type { TicketFormValues } from '@/lib/form';
import { ArrowLeftOutlined } from '@ant-design/icons';

const CREATE_TICKET_FIELDS = [
  'title',
  'description',
  'priority',
  'createdBy',
  'assignedTo',
] as const;

export function CreateTicketPage() {
  const navigate = useNavigate();
  const { userId } = useCurrentUser();
  const { users, loading: usersLoading, error: usersError, reload } = useUsers();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (
    values: TicketFormValues,
    setError: UseFormSetError<TicketFormValues>,
  ) => {
    setSubmitting(true);
    setFormError(null);

    try {
      const response = await createTicket({
        title: values.title,
        description: values.description,
        priority: values.priority,
        createdBy: values.createdBy,
        assignedTo: values.assignedTo ?? null,
      });

      message.success('Ticket created successfully');
      void navigate(`/tickets/${response.data.id}`);
    } catch (error) {
      const mapped = applyApiFieldErrors(
        error,
        setError,
        CREATE_TICKET_FIELDS,
      );

      if (!mapped) {
        const errorMessage = getApiErrorMessage(error);
        setFormError(errorMessage);
        message.error(errorMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Create Ticket"
        subtitle="Submit a new support request"
        extra={
          <Link to="/tickets">
            <Button icon={<ArrowLeftOutlined />}>Back to list</Button>
          </Link>
        }
      />

      {usersLoading && users.length === 0 ? (
        <LoadingSpinner tip="Loading users..." />
      ) : usersError ? (
        <ErrorAlert
          message="Unable to load users"
          description={usersError}
          onRetry={() => void reload()}
        />
      ) : (
        <Card>
          {formError ? (
            <div style={{ marginBottom: '1rem' }}>
              <ErrorAlert
                message="Unable to create ticket"
                description={formError}
              />
            </div>
          ) : null}
          <TicketForm
            users={users}
            usersLoading={usersLoading}
            defaultCreatedBy={userId}
            submitting={submitting}
            onSubmit={handleSubmit}
            onCancel={() => void navigate('/tickets')}
          />
        </Card>
      )}
    </>
  );
}
