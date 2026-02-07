import { apiClient } from '../config/api';
import { User } from '../types/auth';
import { ID, PaginatedResponse, ApiError } from '../types/common';

/**
 * @interface UpdateUserRequest
 * @description Defines the payload for updating an existing user's profile.
 *              Fields are optional to allow partial updates.
 */
interface UpdateUserRequest {
  name?: string;
  email?: string;
  // Add other updatable fields as needed, e.g., 'password', 'roles', etc.
  // For now, keeping it simple based on the User type.
}

/**
 * @interface UserResponse
 * @description Standard response wrapper for a single User object, typically returned
 *              by API endpoints fetching or updating a single user.
 */
interface UserResponse {
  data: User;
}

/**
 * @const memberService
 * @description A service for interacting with the user/member-related API endpoints.
 *              Provides methods for fetching, updating, and deleting user profiles.
 *              This service assumes API endpoints like /api/v1/users exist for member management.
 */
export const memberService = {
  /**
   * Fetches a paginated list of all users/members.
   * @param page The page number to fetch (optional, defaults to 1).
   * @param perPage The number of items per page (optional, defaults to 10).
   * @returns A promise that resolves to a PaginatedResponse of User objects.
   * @throws ApiError if the API call fails.
   */
  async getUsers(page: number = 1, perPage: number = 10): Promise<PaginatedResponse<User>> {
    try {
      const response = await apiClient.get<PaginatedResponse<User>>(`/api/v1/users`, {
        params: { page, per_page: perPage },
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching users:', error);
      throw new ApiError(error.response?.data?.message || 'Failed to fetch users', error.response?.status, error.response?.data?.errors);
    }
  },

  /**
   * Fetches a single user/member by their ID.
   * @param userId The ID of the user to fetch.
   * @returns A promise that resolves to a User object.
   * @throws ApiError if the API call fails or user is not found.
   */
  async getUserById(userId: ID): Promise<User> {
    try {
      const response = await apiClient.get<UserResponse>(`/api/v1/users/${userId}`);
      return response.data.data;
    } catch (error: any) {
      console.error(`Error fetching user with ID ${userId}:`, error);
      throw new ApiError(error.response?.data?.message || `Failed to fetch user with ID ${userId}`, error.response?.status, error.response?.data?.errors);
    }
  },

  /**
   * Updates an existing user's profile.
   * @param userId The ID of the user to update.
   * @param data The partial data to update the user with.
   * @returns A promise that resolves to the updated User object.
   * @throws ApiError if the API call fails.
   */
  async updateUser(userId: ID, data: UpdateUserRequest): Promise<User> {
    try {
      const response = await apiClient.put<UserResponse>(`/api/v1/users/${userId}`, data);
      return response.data.data;
    } catch (error: any) {
      console.error(`Error updating user with ID ${userId}:`, error);
      throw new ApiError(error.response?.data?.message || `Failed to update user with ID ${userId}`, error.response?.status, error.response?.data?.errors);
    }
  },

  /**
   * Deletes a user by their ID.
   * This operation typically requires administrative privileges.
   * @param userId The ID of the user to delete.
   * @returns A promise that resolves when the user is successfully deleted (no content usually).
   * @throws ApiError if the API call fails.
   */
  async deleteUser(userId: ID): Promise<void> {
    try {
      await apiClient.delete(`/api/v1/users/${userId}`);
    } catch (error: any) {
      console.error(`Error deleting user with ID ${userId}:`, error);
      throw new ApiError(error.response?.data?.message || `Failed to delete user with ID ${userId}`, error.response?.status, error.response?.data?.errors);
    }
  },
};
