import { apiClient } from '../config/api';
import {
  ApiKey,
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
  PaginatedApiKeysResponse,
  ApiKeyStatus,
  ApiKeyResponse,
} from '../types/api-key';
import { ID } from '../types/common';

export const apiKeyService = {
  /**
   * Fetches a paginated list of API keys for a specific repository.
   * @param repositoryId The ID of the API repository.
   * @param page The page number to fetch.
   * @param perPage The number of items per page.
   * @returns A promise that resolves to a paginated list of API keys.
   */
  fetchApiKeys: async (repositoryId: ID, page: number = 1, perPage: number = 10): Promise<PaginatedApiKeysResponse> => {
    const response = await apiClient.get<PaginatedApiKeysResponse>(`/api/v1/repositories/${repositoryId}/api-keys`, {
      params: { page, per_page: perPage },
    });
    return response.data;
  },

  /**
   * Fetches a single API key by its ID for a specific repository.
   * @param repositoryId The ID of the API repository.
   * @param apiKeyId The ID of the API key.
   * @returns A promise that resolves to the API key.
   */
  fetchApiKeyById: async (repositoryId: ID, apiKeyId: ID): Promise<ApiKey> => {
    const response = await apiClient.get<ApiKeyResponse>(`/api/v1/repositories/${repositoryId}/api-keys/${apiKeyId}`);
    return response.data.data;
  },

  /**
   * Creates a new API key for a specific repository.
   * @param repositoryId The ID of the API repository.
   * @param data The data for creating the API key.
   * @returns A promise that resolves to the newly created API key.
   */
  createApiKey: async (repositoryId: ID, data: CreateApiKeyRequest): Promise<ApiKey> => {
    const response = await apiClient.post<ApiKeyResponse>(`/api/v1/repositories/${repositoryId}/api-keys`, data);
    return response.data.data;
  },

  /**
   * Updates an existing API key for a specific repository.
   * @param repositoryId The ID of the API repository.
   * @param apiKeyId The ID of the API key to update.
   * @param data The data for updating the API key.
   * @returns A promise that resolves to the updated API key.
   */
  updateApiKey: async (repositoryId: ID, apiKeyId: ID, data: UpdateApiKeyRequest): Promise<ApiKey> => {
    const response = await apiClient.put<ApiKeyResponse>(`/api/v1/repositories/${repositoryId}/api-keys/${apiKeyId}`, data);
    return response.data.data;
  },

  /**
   * Revokes a specific API key for a repository.
   * This is implemented as an update to set the status to REVOKED.
   * @param repositoryId The ID of the API repository.
   * @param apiKeyId The ID of the API key to revoke.
   * @returns A promise that resolves to the revoked API key.
   */
  revokeApiKey: async (repositoryId: ID, apiKeyId: ID): Promise<ApiKey> => {
    const response = await apiClient.put<ApiKeyResponse>(`/api/v1/repositories/${repositoryId}/api-keys/${apiKeyId}`, {
      status: ApiKeyStatus.REVOKED,
    });
    return response.data.data;
  },

  /**
   * Deletes an API key for a specific repository.
   * @param repositoryId The ID of the API repository.
   * @param apiKeyId The ID of the API key to delete.
   * @returns A promise that resolves when the API key is successfully deleted.
   */
  deleteApiKey: async (repositoryId: ID, apiKeyId: ID): Promise<void> => {
    await apiClient.delete(`/api/v1/repositories/${repositoryId}/api-keys/${apiKeyId}`);
  },
};
