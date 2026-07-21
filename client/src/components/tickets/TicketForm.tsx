import { Button, Form, Input, Select, Space } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm, type UseFormSetError } from 'react-hook-form';
import {
  ticketFormResolver,
  type TicketFormValues,
} from '@/lib/form';
import { formatPriorityLabel } from '@/lib/format';
import type { User } from '@/types/api';

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;

interface TicketFormProps {
  users: User[];
  usersLoading?: boolean;
  defaultCreatedBy?: number | null;
  submitting?: boolean;
  onSubmit: (
    values: TicketFormValues,
    setError: UseFormSetError<TicketFormValues>,
  ) => Promise<void>;
  onCancel: () => void;
}

export function TicketForm({
  users,
  usersLoading = false,
  defaultCreatedBy = null,
  submitting = false,
  onSubmit,
  onCancel,
}: TicketFormProps) {
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<TicketFormValues>({
    resolver: ticketFormResolver,
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      createdBy: defaultCreatedBy ?? undefined,
      assignedTo: null,
    },
  });

  useEffect(() => {
    if (defaultCreatedBy != null) {
      setValue('createdBy', defaultCreatedBy);
    }
  }, [defaultCreatedBy, setValue]);

  const submit = handleSubmit(async (values) => {
    await onSubmit(values, setError);
  });

  const userOptions = users.map((user) => ({
    value: user.id,
    label: `${user.name} (${user.role})`,
  }));

  return (
    <Form layout="vertical" onFinish={() => void submit()}>
      <Form.Item
        label="Title"
        required
        validateStatus={errors.title ? 'error' : undefined}
        help={errors.title?.message}
      >
        <Controller
          control={control}
          name="title"
          render={({ field }) => (
            <Input {...field} disabled={submitting} maxLength={200} />
          )}
        />
      </Form.Item>
      <Form.Item
        label="Description"
        required
        validateStatus={errors.description ? 'error' : undefined}
        help={errors.description?.message}
      >
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <Input.TextArea
              {...field}
              rows={4}
              disabled={submitting}
              maxLength={5000}
            />
          )}
        />
      </Form.Item>
      <Form.Item
        label="Priority"
        required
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
      <Form.Item
        label="Created by"
        required
        validateStatus={errors.createdBy ? 'error' : undefined}
        help={errors.createdBy?.message}
      >
        <Controller
          control={control}
          name="createdBy"
          render={({ field }) => (
            <Select
              {...field}
              value={field.value ?? undefined}
              onChange={(value) => field.onChange(value)}
              placeholder="Select creator"
              loading={usersLoading}
              disabled={submitting || usersLoading}
              options={userOptions}
            />
          )}
        />
      </Form.Item>
      <Form.Item
        label="Assignee"
        validateStatus={errors.assignedTo ? 'error' : undefined}
        help={errors.assignedTo?.message}
      >
        <Controller
          control={control}
          name="assignedTo"
          render={({ field }) => (
            <Select
              allowClear
              placeholder="Unassigned"
              value={field.value ?? undefined}
              onChange={(value) => field.onChange(value ?? null)}
              loading={usersLoading}
              disabled={submitting || usersLoading}
              options={userOptions}
            />
          )}
        />
      </Form.Item>
      <Space>
        <Button type="primary" htmlType="submit" loading={submitting}>
          Create ticket
        </Button>
        <Button htmlType="button" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          htmlType="button"
          disabled={submitting}
          onClick={() =>
            reset({
              title: '',
              description: '',
              priority: 'medium',
              createdBy: defaultCreatedBy ?? undefined,
              assignedTo: null,
            })
          }
        >
          Reset
        </Button>
      </Space>
    </Form>
  );
}
