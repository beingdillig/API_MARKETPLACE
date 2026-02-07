import React, { createContext, useMemo, ReactNode } from 'react';
import { AuthContextType } from '../types/auth';
import { useAuthStore } from '../store/authStore'; // Primary source of auth state

// Create the Auth Context with an undefined default value.
// Consumers must be wrapped by AuthProvider.
// The type is AuthContextType | undefined because it's undefined initially
// and will be provided by the AuthProvider.
const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // Use the Zustand store for the actual authentication state and logic
  const {
    user,
    tokens,
    isAuthenticated,
    loading,
    error,
    login,
    signup,
    logout,
  } = useAuthStore();

  // Memoize the context value to prevent unnecessary re-renders of consumers
  // when the provider itself re-renders but the underlying state hasn't changed.
  const contextValue = useMemo(
    () => ({
      user,
      tokens,
      isAuthenticated,
      loading,
      error,
      login,
      signup,
      logout,
    }),
    [user, tokens, isAuthenticated, loading, error, login, signup, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Export AuthContext itself so that src/hooks/useAuth.ts can import it
// and define the useContext hook there.
export { AuthContext };
