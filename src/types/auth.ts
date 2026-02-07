import { ID, Timestamp, LoadingState, ApiError } from './common';

/**
 * Represents the structure of an authenticated user.
 */
export interface User {
  id: ID;
  name: string;
  email: string;
  created_at: Timestamp;
  updated_at: Timestamp;
  // Add any other user-specific fields as needed, e.g., roles, profile_image_url
}

/**
 * Represents the authentication tokens received after login or signup.
 */
export interface AuthTokens {
  access_token: string;
  refresh_token?: string; // Optional, depending on backend implementation
  expires_in?: number; // Time in seconds until access_token expires
  token_type?: string; // e.g., "Bearer"
}

/**
 * Represents the full response object from a successful authentication (login/signup) API call.
 */
export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

/**
 * Represents the payload for a user login request.
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Represents the payload for a user signup (registration) request.
 */
export interface SignupRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string; // Often required for backend validation
}

/**
 * Defines the shape of the authentication context or state management store.
 * This includes user data, authentication status, loading state, errors, and authentication actions.
 */
export interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  loading: LoadingState;
  error: ApiError | null;
  login: (credentials: LoginRequest) => Promise<void>;
  signup: (userData: SignupRequest) => Promise<void>;
  logout: () => void;
  // Potentially a function to refresh tokens if applicable
  // refreshTokens: () => Promise<void>;
}

/**
 * Defines the shape of the authentication state managed by a state management library like Zustand.
 * This typically holds the raw state without the action functions, which are defined separately.
 */
export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  loading: LoadingState;
  error: ApiError | null;
  // Actions would be defined separately in the store implementation
  // setAuth: (user: User, tokens: AuthTokens) => void;
  // clearAuth: () => void;
  // setLoading: (state: LoadingState) => void;
  // setError: (error: ApiError | null) => void;
}
