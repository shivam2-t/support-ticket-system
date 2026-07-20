import { Button, Table } from 'antd';
import type { TablePaginationConfig, TableProps } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { PaginationMeta, TicketSummary } from '@/types/api';
import { formatDateTime } from '@/lib/format';
import { PriorityTag } from './PriorityTag';
import { StatusBadge } from './StatusBadge';

export interface TicketTableProps {
  tickets: TicketSummary[];
  meta: PaginationMeta;
  loading?: boolean;
  onPageChange: (page: number, pageSize: number) => void;
}

export function TicketTable({
  tickets,
  meta,
  loading = false,
  onPageChange,
}: TicketTableProps) {
  const navigate = useNavigate();

  const columns: TableProps<TicketSummary>['columns'] = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: TicketSummary['priority']) => (
        <PriorityTag priority={priority} />
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: TicketSummary['status']) => (
        <StatusBadge status={status} />
      ),
    },
    {
      title: 'Assignee',
      dataIndex: 'assignedTo',
      key: 'assignedTo',
      render: (assignedTo: TicketSummary['assignedTo']) =>
        assignedTo?.name ?? 'Unassigned',
    },
    {
      title: 'Updated',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      render: (updatedAt: string) => formatDateTime(updatedAt),
    },
    {
      title: 'Action',
      key: 'action',
      width: 100,
      render: (_value, record) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={(event) => {
            event.stopPropagation();
            navigate(`/tickets/${record.id}`);
          }}
          aria-label={`View ticket ${record.id}`}
        >
          View
        </Button>
      ),
    },
  ];

  const pagination: TablePaginationConfig = {
    current: meta.page,
    pageSize: meta.limit,
    total: meta.total,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (total) => `${total} tickets`,
    onChange: onPageChange,
  };

  return (
    <Table<TicketSummary>
      rowKey="id"
      columns={columns}
      dataSource={tickets}
      loading={loading}
      pagination={pagination}
      onRow={(record) => ({
        onClick: () => navigate(`/tickets/${record.id}`),
        style: { cursor: 'pointer' },
      })}
      scroll={{ x: 800 }}
    />
  );
}
