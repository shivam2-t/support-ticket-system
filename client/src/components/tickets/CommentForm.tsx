import { Alert, Button, Form, Input } from 'antd';
import { Controller, useForm } from 'react-hook-form';
import {
  commentFormResolver,
  type CommentFormValues,
} from '@/lib/form';

interface CommentFormProps {
  disabled?: boolean;
  submitting?: boolean;
  currentUserMissing?: boolean;
  onSubmit: (values: CommentFormValues) => Promise<void>;
}

export function CommentForm({
  disabled = false,
  submitting = false,
  currentUserMissing = false,
  onSubmit,
}: CommentFormProps) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CommentFormValues>({
    resolver: commentFormResolver,
    defaultValues: { message: '' },
  });

  const submit = handleSubmit(async (values) => {
    await onSubmit(values);
    reset({ message: '' });
  });

  return (
    <Form layout="vertical" onFinish={() => void submit()}>
      {currentUserMissing ? (
        <Alert
          type="warning"
          showIcon
          message="Select a current user in the header before posting a comment."
          style={{ marginBottom: '1rem' }}
        />
      ) : null}
      <Form.Item
        label="Add comment"
        validateStatus={errors.message ? 'error' : undefined}
        help={errors.message?.message}
      >
        <Controller
          control={control}
          name="message"
          render={({ field }) => (
            <Input.TextArea
              {...field}
              rows={3}
              placeholder="Write a comment..."
              disabled={disabled || submitting || currentUserMissing}
            />
          )}
        />
      </Form.Item>
      <Button
        type="primary"
        htmlType="submit"
        loading={submitting}
        disabled={disabled || currentUserMissing}
      >
        Post comment
      </Button>
    </Form>
  );
}
