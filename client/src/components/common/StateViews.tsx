import { Alert, Empty, Spin } from 'antd';
import type { AlertProps } from 'antd';

interface LoadingSpinnerProps {
  tip?: string;
  fullPage?: boolean;
}

export function LoadingSpinner({
  tip = 'Loading...',
  fullPage = false,
}: LoadingSpinnerProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: fullPage ? '4rem 1rem' : '2rem 1rem',
        minHeight: fullPage ? '50vh' : undefined,
      }}
    >
      <Spin tip={tip} size="large" />
    </div>
  );
}

interface ErrorAlertProps {
  message?: string;
  description?: string;
  onRetry?: () => void;
  type?: AlertProps['type'];
}

export function ErrorAlert({
  message = 'Something went wrong',
  description,
  onRetry,
  type = 'error',
}: ErrorAlertProps) {
  return (
    <Alert
      type={type}
      message={message}
      description={description}
      showIcon
      action={
        onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            style={{
              background: 'none',
              border: 'none',
              color: '#1677ff',
              cursor: 'pointer',
              padding: 0,
              font: 'inherit',
            }}
          >
            Retry
          </button>
        ) : undefined
      }
    />
  );
}

interface EmptyStateProps {
  description?: string;
}

export function EmptyState({
  description = 'No data found',
}: EmptyStateProps) {
  return <Empty description={description} />;
}
