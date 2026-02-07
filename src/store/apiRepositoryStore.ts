import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  ApiRepository,
  ApiRepositoryState,
  CreateApiRepositoryRequest,
  UpdateApiRepositoryRequest,
} from '../types/api-repository';
import { ID, LoadingState, ApiError } from '../types/common';
import { apiRepositoryService } from '../services/api-repository-service';

export const useApiRepositoryStore = create<ApiRepositoryState>()(
  devtools(
    (set) => ({
      repositories: [],
      currentRepository: null,
      loading: 'idle',
      error: null,

      fetchRepositories: async (page = 1, perPage = 10, query?: string, tags?: string[]) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiRepositoryService.fetchRepositories(page, perPage, query, tags);
          set({ repositories: response.data, loading: 'success' });
        } catch (err) {
          const error = err as ApiError;
          set({ error, loading: 'error' });
        }
      },

      fetchRepositoryById: async (id: ID) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiRepositoryService.fetchRepositoryById(id);
          set({ currentRepository: response.data, loading: 'success' });
        } catch (err) {
          const error = err as ApiError;
          set({ error, loading: 'error' });
        }
      },

      createRepository: async (data: CreateApiRepositoryRequest) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiRepositoryService.createRepository(data);
          set((state) => ({
            repositories: [...state.repositories, response.data],
            currentRepository: response.data,
            loading: 'success',
          }));
          return response.data; // Return the created repository
        } catch (err) {
          const error = err as ApiError;
          set({ error, loading: 'error' });
          throw error; // Re-throw to allow component to handle
        }
      },

      updateRepository: async (id: ID, data: UpdateApiRepositoryRequest) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiRepositoryService.updateRepository(id, data);
          set((state) => ({
            repositories: state.repositories.map((repo) =>
              repo.id === id ? response.data : repo
            ),
            currentRepository: state.currentRepository?.id === id ? response.data : state.currentRepository,
            loading: 'success',
          }));
          return response.data; // Return the updated repository
        } catch (err) {
          const error = err as ApiError;
          set({ error, loading: 'error' });
          throw error;
        }
      },

      deleteRepository: async (id: ID) => {
        set({ loading: 'loading', error: null });
        try {
          await apiRepositoryService.deleteRepository(id);
          set((state) => ({
            repositories: state.repositories.filter((repo) => repo.id !== id),
            currentRepository: state.currentRepository?.id === id ? null : state.currentRepository,
            loading: 'success',
          }));
        } catch (err) {
          const error = err as ApiError;
          set({ error, loading: 'error' });
          throw error;
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    { name: 'api-repository-store' } // Devtools name for easier debugging
  )
);