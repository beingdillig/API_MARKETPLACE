import React, { useEffect, useState, useCallback } from 'react';
import { Table, Column } from '../ui/Table';
import { Spinner } from '../ui/Spinner';
import { ErrorMessage } from '../ui/ErrorMessage';
import { UsageLog, PaginatedUsageLogsResponse, FetchUsageLogsFilters } from '../../types/usage-log';
import { ID } from '../../types/common';
import { useUsageLogStore } from '../../store/usageLogStore';

interface UsageLogTableProps {
  repositoryId?: ID;
  apiKeyId?: ID;
  userId?: ID;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
}

export const UsageLogTable: React.FC<UsageLogTableProps> = ({
  repositoryId,
  apiKeyId,
  userId,
  startDate,
  endDate,
}) => {
  const {
    usageLogs,
    loading,
    error,
    fetchUsageLogs,
    clearError,
  } = useUsageLogStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [perPage] = useState(10); // Default items per page, can be made configurable

  const fetchLogs = useCallback(() => {
    const filters: FetchUsageLogsFilters = {
      repositoryId,
      apiKeyId,
      userId,
      startDate,
      endDate,
    };
    fetchUsageLogs(currentPage, perPage, filters);
  }, [currentPage, perPage, repositoryId, apiKeyId, userId, startDate, endDate, fetchUsageLogs]);

  useEffect(() => {
    fetchLogs();
    return () => {
      clearError();
    };
  }, [fetchLogs, clearError]);

  const columns: Column<UsageLog>[] = [
    {
      header: 'ID',
      accessor: 'id',
      className: 'w-16 px-4 py-2',
    },
    {
      header: 'API Key ID',
      accessor: 'api_key_id',
      className: 'w-24 px-4 py-2',
    },
    {
      header: 'Repository ID',
      accessor: 'api_repository_id',
      className: 'w-24 px-4 py-2',
    },
    {
      header: 'Endpoint',
      accessor: 'endpoint',
      className: 'w-48 px-4 py-2',
    },
    {
      header: 'Method',
      accessor: 'method',
      className: 'w-20 px-4 py-2',
    },
    {
      header: 'Status',
      accessor: 'status_code',
      className: 'w-20 px-4 py-2',
    },
    {
      header: 'Response Time (ms)',
      accessor: 'response_time_ms',
      className: 'w-32 px-4 py-2',
    },
    {
      header: 'Request IP',
      accessor: 'request_ip',
      className: 'w-32 px-4 py-2',
    },
    {
      header: 'Timestamp',
      accessor: 'created_at',
      render: (log) => (
        <span className="text-sm text-gray-600">
          {log.created_at ? new Date(log.created_at).toLocaleString() : 'N/A'}
        </span>
      ),
      className: 'w-40 px-4 py-2',
    },
  ];

  if (loading === 'loading') {
    return (
      <div className="flex justify-center items-center p-6">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <ErrorMessage message={error.message || 'Failed to load usage logs.'} />
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg p-6">
      <h2 className="text-2xl font-semibold text-gray-800 mb-6">API Usage Logs</h2>
      <Table
        columns={columns}
        data={usageLogs?.data || []}
        rowKeyExtractor={(row) => row.id}
        emptyMessage="No usage logs found for the selected criteria."
        className="min-w-full divide-y divide-gray-200"
      />
      {/* Basic Pagination Controls */}
      {usageLogs?.meta && usageLogs.meta.last_page > 1 && (
        <div className="flex justify-between items-center mt-6">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            Previous
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage} of {usageLogs.meta.last_page}
          </span>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(usageLogs.meta.last_page, prev + 1))}
            disabled={currentPage === usageLogs.meta.last_page}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
