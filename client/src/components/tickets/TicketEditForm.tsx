import { Button, Form, Input, Select, Space } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ticketEditResolver,
  type TicketEditValues,
} from '@/lib/form';
import type { TicketDetail } from '@/types/api';
import { formatPriorityLabel } from '@/lib/format';

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;

interface TicketEditFormProps {
  ticket: TicketDetail;
  submitting?: boolean;
  onSubmit: (values: TicketEditValues) => Promise<void>;
}

export function TicketEditForm({
  ticket,
  submitting = false,
  onSubmit,
}: TicketEditFormProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TicketEditValues>({
    resolver: ticketEditResolver,
    defaultValues: {
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
    },
  });

  useEffect(() => {
    reset({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
    });
  }, [ticket, reset]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
  });

  return (
    <Form layout="vertical" onFinish={() => void submit()}>
      <Form.Item
        label="Title"
        validateStatus={errors.title ? 'error' : undefined}
        help={errors.title?.message}
      >
        <Controller
          control={control}
          name="title"
          render={({ field }) => <Input {...field} disabled={submitting} />}
        />
      </Form.Item>
      <Form.Item
        label="Description"
        validateStatus={errors.description ? 'error' : undefined}
        help={errors.description?.message}
      >
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <Input.TextArea {...field} rows={4} disabled={submitting} />
          )}
        />
      </Form.Item>
      <Form.Item
        label="Priority"
        validateStatus={errors.priority ? 'error' : undefined}
        help={errors.priority?.message}
      >
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <Select
              {...field}
              disabled={submitting}
              options={PRIORITY_OPTIONS.map((priority) => ({
                value: priority,
                label: formatPriorityLabel(priority),
              }))}
            />
          )}
        />
      </Form.Item>
      <Space>
        <Button type="primary" htmlType="submit" loading={submitting}>
          Save changes
        </Button>
        <Button
          htmlType="button"
          disabled={submitting}
          onClick={() =>
            reset({
              title: ticket.title,
              description: ticket.description,
              priority: ticket.priority,
            })
          }
        >
          Reset
        </Button>
      </Space>
    </Form>
  );
}
