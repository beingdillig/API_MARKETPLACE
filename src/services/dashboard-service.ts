import { apiClient } from '../config/api';
import { ID, PaginatedResponse, ApiError } from '../types/common';
import { UsageLog, PaginatedUsageLogsResponse } from '../types/usage-log';

/**
 * Interface for defining filters when fetching API usage logs.
 */
interface FetchUsageLogsFilters {
  repositoryId?: ID;
  apiKeyId?: ID;
  userId?: ID;
  startDate?: string; // Format: YYYY-MM-DD
  endDate?: string;   // Format: YYYY-MM-DD
}

/**
 * Service for interacting with dashboard-related API endpoints,
 * primarily focused on fetching API usage logs and potentially aggregated data.
 */
export const dashboardService = {
  /**
   * Fetches a paginated list of API usage logs.
   * @param page The page number to fetch (default: 1).
   * @param perPage The number of items per page (default: 10).
   * @param filters Optional filters for usage logs (repositoryId, apiKeyId, userId, startDate, endDate).
   * @returns A promise that resolves to a PaginatedUsageLogsResponse.
   * @throws ApiError if the API request fails.
   */
  fetchUsageLogs: async (
    page: number = 1,
    perPage: number = 10,
    filters?: FetchUsageLogsFilters
  ): Promise<PaginatedUsageLogsResponse> => {
    try {
      const params: Record<string, any> = {
        page,
        per_page: perPage,
      };

      if (filters?.repositoryId) {
        params.repository_id = filters.repositoryId;
      }
      if (filters?.apiKeyId) {
        params.api_key_id = filters.apiKeyId;
      }
      if (filters?.userId) {
        params.user_id = filters.userId;
      }
      if (filters?.startDate) {
        params.start_date = filters.startDate;
      }
      if (filters?.endDate) {
        params.end_date = filters.endDate;
      }

      const response = await apiClient.get<PaginatedUsageLogsResponse>('/api/v1/usage-logs', { params });
      return response.data;
    } catch (error) {
      // Re-throw the error to be handled by the calling context (e.g., a hook or component)
      throw error;
    }
  },

  /**
   * Fetches a single API usage log by its ID.
   * @param logId The ID of the usage log to fetch.
   * @returns A promise that resolves to a UsageLog object.
   * @throws ApiError if the API request fails or the log is not found.
   */
  fetchUsageLogById: async (logId: ID): Promise<UsageLog> => {
    try {
      const response = await apiClient.get<{ data: UsageLog }>(`/api/v1/usage-logs/${logId}`);
      return response.data.data;
    } catch (error) {
      // Re-throw the error to be handled by the calling context
      throw error;
    }
  },

  // Additional dashboard-specific aggregation methods could be added here
  // For example, fetching daily/monthly usage summaries, top APIs, etc.,
  // once corresponding backend endpoints are available.
};
