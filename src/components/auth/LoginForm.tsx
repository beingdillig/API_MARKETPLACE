import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import useFormValidation from '../../hooks/useFormValidation';
import { LoginRequest } from '../../types/auth';
import { FormValidationErrors } from '../../types/common';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';

const LoginForm: React.FC = () => {
  const { login, loading: authLoading, error: authError, clearError } = useAuthStore();

  const validate = useCallback((values: LoginRequest) => {
    const newErrors: FormValidationErrors<LoginRequest> = {};
    if (!values.email) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      newErrors.email = 'Email address is invalid.';
    }
    if (!values.password) {
      newErrors.password = 'Password is required.';
    }
    return newErrors;
  }, []);

  const { 
    formData,
    errors,
    handleChange,
    handleSubmit,
    isSubmitting,
  } = useFormValidation<LoginRequest>(
    { email: '', password: '' },
    validate
  );

  const onSubmit = useCallback(async () => {
    clearError();
    await login(formData);
  }, [formData, login, clearError]);

  const isLoading = authLoading === 'loading' || isSubmitting;

  return (
    <Card className="w-full max-w-md p-8 space-y-6">
      <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white">Login</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {authError && <ErrorMessage message={authError.message} className="mb-4" />}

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

        <Button
          type="submit"
          className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          disabled={isLoading}
        >
          {isLoading ? <Spinner size="sm" /> : 'Login'}
        </Button>
      </form>
      <p className="text-center text-sm text-gray-600 dark:text-gray-400">
        Don't have an account?{' '}
        <Link to="/signup" className="font-medium text-blue-600 hover:text-blue-500">
          Sign up
        </Link>
      </p>
    </Card>
  );
};

export default LoginForm;