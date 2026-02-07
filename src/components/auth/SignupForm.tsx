import React, { useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import useFormValidation from '../../hooks/useFormValidation';
import { SignupRequest } from '../../types/auth';
import { FormValidationErrors } from '../../types/common';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';

export const SignupForm: React.FC = () => {
  const navigate = useNavigate();
  const signup = useAuthStore((state) => state.signup);
  const authLoading = useAuthStore((state) => state.loading);
  const authError = useAuthStore((state) => state.error);
  const clearAuthError = useAuthStore((state) => state.clearError);

  const initialFormState: SignupRequest = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  };

  const validate = useCallback((values: SignupRequest): FormValidationErrors<SignupRequest> => {
    const errors: FormValidationErrors<SignupRequest> = {};

    if (!values.name) {
      errors.name = 'Name is required.';
    }

    if (!values.email) {
      errors.email = 'Email is required.';
    } else if (!/\S+@\S+\.\S+/.test(values.email)) {
      errors.email = 'Email address is invalid.';
    }

    if (!values.password) {
      errors.password = 'Password is required.';
    } else if (values.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (!values.password_confirmation) {
      errors.password_confirmation = 'Password confirmation is required.';
    } else if (values.password !== values.password_confirmation) {
      errors.password_confirmation = 'Passwords do not match.';
    }

    return errors;
  }, []);

  const {
    formData,
    errors,
    handleChange,
    handleSubmit,
    isSubmitting,
  } = useFormValidation<SignupRequest>(initialFormState, validate);

  const onSubmit = useCallback(async (data: SignupRequest) => {
    clearAuthError();
    try {
      await signup(data);
      navigate('/dashboard');
    } catch (apiError: any) {
      console.error('Signup API error:', apiError);
    }
  }, [signup, navigate, clearAuthError]);

  useEffect(() => {
    return () => {
      clearAuthError();
    };
  }, [clearAuthError]);

  const isLoading = isSubmitting || authLoading === 'loading';

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900">
      <Card className="w-full max-w-md p-8 space-y-6">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white">
          Create an Account
        </h2>
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(onSubmit)(e); }} className="space-y-4">
          {authError && (
            <ErrorMessage message={authError.message || 'An unexpected error occurred during signup.'} />
          )}

          <Input
            label="Name"
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            disabled={isLoading}
          />
          <Input
            label="Email"
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
            disabled={isLoading}
          />
          <Input
            label="Password"
            id="password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            disabled={isLoading}
          />
          <Input
            label="Confirm Password"
            id="password_confirmation"
            name="password_confirmation"
            type="password"
            value={formData.password_confirmation}
            onChange={handleChange}
            error={errors.password_confirmation}
            disabled={isLoading}
          />

          <Button
            type="submit"
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            disabled={isLoading}
          >
            {isLoading ? <Spinner size="sm" /> : 'Sign Up'}
          </Button>
        </form>
        <p className="text-center text-sm text-gray-600 dark:text-gray-400">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
            Log In
          </Link>
        </p>
      </Card>
    </div>
  );
};