import { ID, Timestamp, PaginatedResponse, LoadingState, ApiError } from './common';

/**
 * @interface UsageLog
 * @description Represents a single API usage log entry, detailing an API call made through the marketplace.
 */
export interface UsageLog {
  id: ID;
  api_key_id: ID;
  api_repository_id: ID;
  user_id: ID; // The ID of the user who owns the API key that made the request
  request_method: string; // HTTP method used (e.g., 'GET', 'POST', 'PUT', 'DELETE')
  request_path: string; // The specific path of the API endpoint accessed (e.g., '/users/123/data')
  status_code: number; // HTTP status code of the response (e.g., 200, 404, 500)
  request_duration_ms: number; // Duration of the API call in milliseconds
  ip_address: string; // IP address of the client making the request
  user_agent: string; // User-Agent header from the client
  response_size_bytes: number; // Size of the response body in bytes
  error_message?: string; // Optional error message for failed requests
  created_at: Timestamp;
  updated_at: Timestamp;
}

/**
 * @interface CreateUsageLogRequest
 * @description Defines the payload for recording a new API usage event.
 *              This aligns with the backend's POST /api/v1/usage-logs request body.
 */
export interface CreateUsageLogRequest {
  api_key_id: ID;
  api_repository_id: ID;
  user_id: ID;
  request_method: string;
  request_path: string;
  status_code: number;
  request_duration_ms: number;
  ip_address: string;
  user_agent: string;
  response_size_bytes: number;
  error_message?: string;
}

/**
 * @interface UsageLogResponse
 * @description Standard response wrapper for a single UsageLog object.
 */
export interface UsageLogResponse {
  data: UsageLog;
}

/**
 * @type PaginatedUsageLogsResponse
 * @description Type alias for a paginated list of UsageLog objects.
 */
export type PaginatedUsageLogsResponse = PaginatedResponse<UsageLog>;

/**
 * @interface FetchUsageLogsFilters
 * @description Filters for fetching usage logs
 */
export interface FetchUsageLogsFilters {
  repositoryId?: ID;
  apiKeyId?: ID;
  userId?: ID;
}

/**
 * @interface UsageLogState
 * @description Defines the structure for API usage log-related state management (e.g., for a Zustand store).
 */
export interface UsageLogState {
  usageLogs: UsageLog[];
  currentUsageLog: UsageLog | null;
  loading: LoadingState;
  error: ApiError | null;

  /**
   * Asynchronously fetches a list of API usage logs.
   * Can be filtered by repository ID, API key ID, or user ID.
   */
  fetchUsageLogs: (filters?: FetchUsageLogsFilters) => Promise<void>;

  /**
   * Asynchronously fetches a single API usage log by its ID.
   * @param logId The ID of the usage log to fetch.
   */
  fetchUsageLogById: (logId: ID) => Promise<void>;

  /**
   * Asynchronously records a new API usage event.
   * @param data The payload containing details of the usage event.
   */
  recordUsage: (data: CreateUsageLogRequest) => Promise<void>;

  /**
   * Clears any error state within the usage log state.
   */
  clearError: () => void;
}
