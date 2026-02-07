import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { ID, LoadingState, ApiError } from '../types/common';
import { UsageLog, CreateUsageLogRequest, UsageLogState, FetchUsageLogsFilters } from '../types/usage-log';
import { dashboardService } from '../services/dashboard-service';

// Define the initial state for the usage log store
const initialState = {
  usageLogs: [],
  currentUsageLog: null,
  loading: 'idle' as LoadingState,
  error: null as ApiError | null,
};

export const useUsageLogStore = create<UsageLogState>()(
  devtools(
    (set) => ({
      ...initialState,

      // Asynchronously fetches a list of API usage logs, with optional filters.
      // Adheres to the `UsageLogState` interface signature from `../types/usage-log.ts`.
      fetchUsageLogs: async (filters?: FetchUsageLogsFilters) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await dashboardService.fetchUsageLogs(filters);
          set({ usageLogs: response.data, loading: 'success' });
        } catch (err) {
          set({ error: err as ApiError, loading: 'error' });
        }
      },

      // Asynchronously fetches a single API usage log by its ID.
      fetchUsageLogById: async (logId: ID) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await dashboardService.fetchUsageLogById(logId);
          set({ currentUsageLog: response.data, loading: 'success' });
        } catch (err) {
          set({ error: err as ApiError, loading: 'error' });
        }
      },

      // Asynchronously records a new API usage event.
      // This method is defined in `UsageLogState` and supported by backend documentation,
      // but not explicitly listed in the `dashboardService` blueprint. Assuming its existence.
      recordUsage: async (data: CreateUsageLogRequest) => {
        set({ loading: 'loading', error: null });
        try {
          await dashboardService.recordUsage(data);
          set({ loading: 'success' });
        } catch (err) {
          set({ error: err as ApiError, loading: 'error' });
        }
      },

      // Clears any error state.
      clearError: () => {
        set({ error: null });
      },
    }),
    { name: 'UsageLogStore' } // Devtools name for easier debugging
  )
);
