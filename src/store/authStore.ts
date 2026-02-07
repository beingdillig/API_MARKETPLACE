import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { AuthState, LoginRequest, SignupRequest, AuthTokens, User, AuthResponse } from '../types/auth';
import { LoadingState, ApiError } from '../types/common';
import { authService } from '../services/auth-service';

// Define the shape of the store, combining AuthState with action methods
interface AuthStore extends AuthState {
  login: (credentials: LoginRequest) => Promise<void>;
  signup: (userData: SignupRequest) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

// Initial state for the authentication store
const initialState: AuthState = {
  user: null,
  tokens: null,
  isAuthenticated: false,
  loading: 'idle',
  error: null,
};

export const useAuthStore = create<AuthStore>()(
  devtools( // Enable Redux DevTools integration
    persist( // Persist store state to localStorage
      (set) => ({
        ...initialState, // Spread initial state

        // Action to handle user login
        login: async (credentials: LoginRequest) => {
          set({ loading: 'loading', error: null }); // Set loading state and clear previous errors
          try {
            const response: AuthResponse = await authService.login(credentials); // Call auth service for login
            set({
              user: response.user,
              tokens: response.tokens,
              isAuthenticated: true,
              loading: 'success',
              error: null,
            });
          } catch (err) {
            const apiError = err as ApiError; // Type assertion for error
            set({
              user: null,
              tokens: null,
              isAuthenticated: false,
              loading: 'error',
              error: apiError,
            });
          }
        },

        // Action to handle user signup
        signup: async (userData: SignupRequest) => {
          set({ loading: 'loading', error: null }); // Set loading state and clear previous errors
          try {
            const response: AuthResponse = await authService.signup(userData); // Call auth service for signup
            set({
              user: response.user,
              tokens: response.tokens,
              isAuthenticated: true,
              loading: 'success',
              error: null,
            });
          } catch (err) {
            const apiError = err as ApiError; // Type assertion for error
            set({
              user: null,
              tokens: null,
              isAuthenticated: false,
              loading: 'error',
              error: apiError,
            });
          }
        },

        // Action to handle user logout
        logout: async () => {
          set({ loading: 'loading', error: null }); // Set loading state and clear previous errors
          try {
            await authService.logout(); // Call auth service for logout (optional, can fail)
          } catch (err) {
            console.error("Logout API call failed, but logging out locally.", err);
            // Continue with local logout even if API call fails for better UX/security
          } finally {
            set({
              user: null,
              tokens: null,
              isAuthenticated: false,
              loading: 'idle',
              error: null,
            });
          }
        },

        // Action to clear any error messages
        clearError: () => {
          set({ error: null });
        },
      }),
      {
        name: 'auth-storage', // Name for the localStorage key
        getStorage: () => localStorage, // Use localStorage for persistence
        // Only persist user, tokens, and isAuthenticated to avoid persisting transient states like loading/error
        partialize: (state) => ({
          user: state.user,
          tokens: state.tokens,
          isAuthenticated: state.isAuthenticated,
        }),
        // The apiClient interceptor in src/config/api.ts is responsible for reading the token
        // from the store's state on each request, so no need for onRehydrateStorage to set headers.
      }
    ),
    { name: 'AuthStore' } // Name for the devtools panel
  )
);