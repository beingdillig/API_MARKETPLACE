import React, { useEffect, useMemo } from 'react';
import { Card } from '../ui/Card';
import { Spinner } from '../ui/Spinner';
import { ErrorMessage } from '../ui/ErrorMessage';
import { useApi } from '../../hooks/useApi';
import { PaginatedUsageLogsResponse, FetchUsageLogsFilters } from '../../types/usage-log';
import { ID } from '../../types/common';
import { AxiosRequestConfig } from 'axios';

interface UsageMetricsCardProps {
  /**
   * Optional: Filter usage metrics by a specific API repository ID.
   */
  repositoryId?: ID;
  /**
   * Optional: Filter usage metrics by a specific user ID.
   */
  userId?: ID;
  /**
   * Optional: Filter usage metrics by a start date (YYYY-MM-DD).
   */
  startDate?: string;
  /**
   * Optional: Filter usage metrics by an end date (YYYY-MM-DD).
   */
  endDate?: string;
}

/**
 * UsageMetricsCard component displays aggregated API usage statistics.
 * It fetches usage logs and calculates total API calls, unique repositories used,
 * and unique API keys used, based on optional filters.
 */
export const UsageMetricsCard: React.FC<UsageMetricsCardProps> = ({
  repositoryId,
  userId,
  startDate,
  endDate,
}) => {
  const { data, loading, error, get } = useApi<PaginatedUsageLogsResponse>();

  useEffect(() => {
    const fetchMetrics = async () => {
      const params: FetchUsageLogsFilters & { page: number; perPage: number } = {
        page: 1,
        perPage: 100, // Fetch a reasonable number of logs for metrics calculation
      };

      if (repositoryId) params.repositoryId = repositoryId;
      if (userId) params.userId = userId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      // Assuming '/api/v1/usage-logs' is the GET endpoint for fetching usage logs,
      // as implied by dashboardService.fetchUsageLogs in the project blueprint.
      await get('/api/v1/usage-logs', { params: params as AxiosRequestConfig['params'] });
    };

    fetchMetrics();
  }, [repositoryId, userId, startDate, endDate, get]);

  const metrics = useMemo(() => {
    if (!data?.data || data.data.length === 0) {
      return {
        totalApiCalls: 0,
        uniqueApiRepositories: 0,
        uniqueApiKeys: 0,
      };
    }

    const logs = data.data;
    const totalApiCalls = logs.length;
    const uniqueApiRepositories = new Set(logs.map(log => log.api_repository_id)).size;
    const uniqueApiKeys = new Set(logs.map(log => log.api_key_id)).size;

    return {
      totalApiCalls,
      uniqueApiRepositories,
      uniqueApiKeys,
    };
  }, [data]);

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Usage Metrics</h3>
      {loading === 'loading' && (
        <div className="flex justify-center items-center h-32">
          <Spinner size="lg" />
        </div>
      )}
      {loading === 'error' && error && (
        <ErrorMessage message={error.message || 'Failed to load usage metrics.'} />
      )}
      {loading === 'success' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-500">Total API Calls</p>
            <p className="text-2xl font-bold text-indigo-600">{metrics.totalApiCalls}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-500">Unique Repositories</p>
            <p className="text-2xl font-bold text-green-600">{metrics.uniqueApiRepositories}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg shadow-sm">
            <p className="text-sm text-gray-500">Unique API Keys</p>
            <p className="text-2xl font-bold text-purple-600">{metrics.uniqueApiKeys}</p>
          </div>
        </div>
      )}
      {loading === 'success' && (!data || data.data.length === 0) && (
        <p className="text-gray-500 text-center mt-4">No usage data available for the selected criteria.</p>
      )}
    </Card>
  );
};
