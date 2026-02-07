import { apiClient } from '../config/api';
import {
  ApiRepository,
  CreateApiRepositoryRequest,
  UpdateApiRepositoryRequest,
  ApiRepositoryResponse,
  PaginatedApiRepositoriesResponse,
} from '../types/api-repository';
import { ID } from '../types/common';

/**
 * Service for interacting with the API Repository API endpoints.
 */
export const apiRepositoryService = {
  /**
   * Fetches a paginated list of API repositories.
   * @param page The page number to fetch. Defaults to 1.
   * @param perPage The number of items per page. Defaults to 10.
   * @param query Optional search query string.
   * @param tags Optional array of tags to filter by.
   * @returns A promise that resolves to a paginated list of API repositories.
   */
  async fetchRepositories(
    page: number = 1,
    perPage: number = 10,
    query?: string,
    tags?: string[],
  ): Promise<PaginatedApiRepositoriesResponse> {
    const params: Record<string, any> = {
      page,
      per_page: perPage,
    };
    if (query) {
      params.query = query;
    }
    if (tags && tags.length > 0) {
      params.tags = tags.join(','); // Assuming tags are comma-separated in query params
    }
    const response = await apiClient.get<PaginatedApiRepositoriesResponse>('/api/v1/repositories', { params });
    return response.data;
  },

  /**
   * Fetches a single API repository by its ID.
   * @param id The ID of the API repository to fetch.
   * @returns A promise that resolves to the API repository data.
   */
  async fetchRepositoryById(id: ID): Promise<ApiRepositoryResponse> {
    const response = await apiClient.get<ApiRepositoryResponse>(`/api/v1/repositories/${id}`);
    return response.data;
  },

  /**
   * Creates a new API repository.
   * @param data The data for the new API repository.
   * @returns A promise that resolves to the created API repository data.
   */
  async createRepository(data: CreateApiRepositoryRequest): Promise<ApiRepositoryResponse> {
    const response = await apiClient.post<ApiRepositoryResponse>('/api/v1/repositories', data);
    return response.data;
  },

  /**
   * Updates an existing API repository.
   * @param id The ID of the API repository to update.
   * @param data The partial data to update the API repository with.
   * @returns A promise that resolves to the updated API repository data.
   */
  async updateRepository(id: ID, data: UpdateApiRepositoryRequest): Promise<ApiRepositoryResponse> {
    const response = await apiClient.put<ApiRepositoryResponse>(`/api/v1/repositories/${id}`, data);
    return response.data;
  },

  /**
   * Deletes an API repository by its ID.
   * @param id The ID of the API repository to delete.
   * @returns A promise that resolves when the deletion is successful.
   */
  async deleteRepository(id: ID): Promise<void> {
    await apiClient.delete(`/api/v1/repositories/${id}`);
  },
};
