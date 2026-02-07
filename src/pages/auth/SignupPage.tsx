import React from 'react';
import { Navigate } from 'react-router-dom';
import { SignupForm } from '../../components/auth/SignupForm';
import { Spinner } from '../../components/ui/Spinner';
import { useAuth } from '../../hooks/useAuth';

const SignupPage: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    // If the user is already authenticated, redirect them to the dashboard or home page.
    // Using 'replace' to prevent going back to the signup page via browser history.
    return <Navigate to="/" replace />;
  }

  // The AuthLayout component already provides the Card wrapper and centering styles.
  // We just need to render the SignupForm itself.
  return <SignupForm />;
};

export default SignupPage;