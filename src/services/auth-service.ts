import { apiClient } from '../config/api';
import { LoginRequest, SignupRequest, AuthResponse } from '../types/auth';
import { ApiError } from '../types/common';

/**
 * Service for handling authentication-related API calls.
 * Provides methods for user login, signup, and logout.
 */
export const authService = {
  /**
   * Authenticates a user with provided credentials.
   * @param credentials - User's email and password.
   * @returns A promise that resolves with AuthResponse containing user data and tokens.
   * @throws {ApiError} If the login fails (e.g., invalid credentials, network error).
   */
  login: async (credentials: LoginRequest): Promise<AuthResponse> => {
    try {
      const response = await apiClient.post<AuthResponse>('/api/v1/auth/login', credentials);
      return response.data;
    } catch (error) {
      // The apiClient interceptor might handle some global errors, but re-throwing allows
      // specific components/hooks to catch and display more granular messages.
      throw error;
    }
  },

  /**
   * Registers a new user with the provided data.
   * @param userData - User's name, email, password, and password confirmation.
   * @returns A promise that resolves with AuthResponse containing new user data and tokens.
   * @throws {ApiError} If the signup fails (e.g., email already exists, validation errors).
   */
  signup: async (userData: SignupRequest): Promise<AuthResponse> => {
    try {
      const response = await apiClient.post<AuthResponse>('/api/v1/auth/signup', userData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Logs out the current user.
   * This typically involves invalidating the server-side session or token.
   * @returns A promise that resolves when the logout is successful.
   * @throws {ApiError} If the logout fails (e.g., network error, token invalidation issue).
   */
  logout: async (): Promise<void> => {
    try {
      // Assuming the backend invalidates the token or session on logout.
      // The actual response data might be empty or a simple success message.
      await apiClient.post('/api/v1/auth/logout');
    } catch (error) {
      throw error;
    }
  },
};
