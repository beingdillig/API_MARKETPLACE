import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
  ApiKeyState,
  PaginatedApiKeysResponse,
} from '../types/api-key';
import { ID, ApiError } from '../types/common';
import { apiKeyService } from '../services/api-key-service';

// Initial state for the API Key store
const initialState: Omit<ApiKeyState, 'fetchApiKeys' | 'fetchApiKeyById' | 'createApiKey' | 'updateApiKey' | 'revokeApiKey' | 'deleteApiKey' | 'clearError'> = {
  apiKeys: [],
  currentApiKey: null,
  loading: 'idle',
  error: null,
};

export const useApiKeyStore = create<ApiKeyState>()(
  devtools(
    (set) => ({
      ...initialState,

      fetchApiKeys: async (repositoryId: ID, page: number = 1, perPage: number = 10) => {
        set({ loading: 'loading', error: null });
        try {
          const response: PaginatedApiKeysResponse = await apiKeyService.fetchApiKeys(repositoryId, page, perPage);
          set({ apiKeys: response.data, loading: 'succeeded' });
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      fetchApiKeyById: async (repositoryId: ID, apiKeyId: ID) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiKeyService.fetchApiKeyById(repositoryId, apiKeyId);
          set({ currentApiKey: response, loading: 'succeeded' });
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      createApiKey: async (repositoryId: ID, data: CreateApiKeyRequest) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiKeyService.createApiKey(repositoryId, data);
          set((state) => ({
            apiKeys: [...state.apiKeys, response],
            loading: 'succeeded',
          }));
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      updateApiKey: async (repositoryId: ID, apiKeyId: ID, data: UpdateApiKeyRequest) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiKeyService.updateApiKey(repositoryId, apiKeyId, data);
          set((state) => ({
            apiKeys: state.apiKeys.map((key) =>
              key.id === apiKeyId ? { ...key, ...response } : key
            ),
            currentApiKey: state.currentApiKey?.id === apiKeyId ? { ...state.currentApiKey, ...response } : state.currentApiKey,
            loading: 'succeeded',
          }));
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      revokeApiKey: async (repositoryId: ID, apiKeyId: ID) => {
        set({ loading: 'loading', error: null });
        try {
          const response = await apiKeyService.revokeApiKey(repositoryId, apiKeyId);
          set((state) => ({
            apiKeys: state.apiKeys.map((key) =>
              key.id === apiKeyId ? { ...key, ...response } : key
            ),
            currentApiKey: state.currentApiKey?.id === apiKeyId ? { ...state.currentApiKey, ...response } : state.currentApiKey,
            loading: 'succeeded',
          }));
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      deleteApiKey: async (repositoryId: ID, apiKeyId: ID) => {
        set({ loading: 'loading', error: null });
        try {
          await apiKeyService.deleteApiKey(repositoryId, apiKeyId);
          set((state) => ({
            apiKeys: state.apiKeys.filter((key) => key.id !== apiKeyId),
            currentApiKey: state.currentApiKey?.id === apiKeyId ? null : state.currentApiKey,
            loading: 'succeeded',
          }));
        } catch (err) {
          const error = err as ApiError;
          set({ error: error.message || 'An error occurred', loading: 'failed' });
        }
      },

      clearError: () => {
        set({ error: null, loading: 'idle' });
      },
    }),
    { name: 'ApiKeyStore' }
  )
);