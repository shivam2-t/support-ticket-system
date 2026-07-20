import { useCallback, useEffect, useState } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { getApiErrorMessage, listTickets } from '@/api';
import {
  EmptyState,
  ErrorAlert,
  LoadingSpinner,
  PageHeader,
} from '@/components/common';
import { TicketFilters } from '@/components/tickets/TicketFilters';
import { TicketTable } from '@/components/tickets/TicketTable';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { PaginationMeta, TicketStatus, TicketSummary } from '@/types/api';

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
};

export function TicketListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | undefined>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(DEFAULT_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(searchInput, 300);

  const hasActiveFilters =
    debouncedSearch.trim().length > 0 || statusFilter !== undefined;

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await listTickets({
        search: debouncedSearch.trim() || undefined,
        status: statusFilter,
        page,
        limit,
      });

      setTickets(response.data);
      setMeta(response.meta);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setTickets([]);
      setMeta((current) => ({ ...current, total: 0 }));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page, limit]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  const handleStatusChange = (value: TicketStatus | undefined) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setStatusFilter(undefined);
    setPage(1);
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setPage(nextPage);
    if (nextPageSize !== limit) {
      setLimit(nextPageSize);
      setPage(1);
    }
  };

  const showInitialLoading = loading && tickets.length === 0 && !error;

  return (
    <>
      <PageHeader
        title="Tickets"
        subtitle="Browse, search, and filter support tickets"
        extra={
          <Link to="/tickets/new">
            <Button type="primary" icon={<PlusOutlined />}>
              Create Ticket
            </Button>
          </Link>
        }
      />

      <TicketFilters
        search={searchInput}
        status={statusFilter}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
        onClear={handleClearFilters}
        disabled={loading && tickets.length === 0 && !error}
      />

      {error ? (
        <ErrorAlert message={error} onRetry={() => void loadTickets()} />
      ) : null}

      {showInitialLoading ? <LoadingSpinner fullPage tip="Loading tickets..." /> : null}

      {!error && !showInitialLoading && tickets.length === 0 ? (
        <EmptyState
          description={
            hasActiveFilters
              ? 'No tickets match your search or filters'
              : 'No tickets yet'
          }
        />
      ) : null}

      {!error && !showInitialLoading && tickets.length > 0 ? (
        <TicketTable
          tickets={tickets}
          meta={meta}
          loading={loading}
          onPageChange={handlePageChange}
        />
      ) : null}
    </>
  );
}
