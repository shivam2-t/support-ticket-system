import { List, Typography } from 'antd';
import type { Comment } from '@/types/api';
import { formatDateTime } from '@/lib/format';
import { EmptyState } from '@/components/common';

interface CommentListProps {
  comments: Comment[];
}

export function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) {
    return <EmptyState description="No comments yet" />;
  }

  return (
    <List
      dataSource={comments}
      renderItem={(comment) => (
        <List.Item>
          <List.Item.Meta
            title={
              <Typography.Text strong>
                {comment.createdBy.name} · {formatDateTime(comment.createdAt)}
              </Typography.Text>
            }
            description={comment.message}
          />
        </List.Item>
      )}
    />
  );
}
