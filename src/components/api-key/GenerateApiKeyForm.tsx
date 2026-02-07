import React, { useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Card } from '../ui/Card';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';
import { CreateApiKeyRequest, ApiKey } from '../../types/api-key';
import { FormValidationErrors } from '../../types/common';
import useFormValidation from '../../hooks/useFormValidation';
import { useApiKeyStore } from '../../store/apiKeyStore';

interface GenerateApiKeyFormProps {
  onSuccess?: (apiKey: ApiKey) => void;
  onCancel?: () => void;
}

const GenerateApiKeyForm: React.FC<GenerateApiKeyFormProps> = ({ onSuccess, onCancel }) => {
  const { repositoryId: repositoryIdParam } = useParams<{ repositoryId: string }>();
  const repositoryId = repositoryIdParam ? parseInt(repositoryIdParam, 10) : undefined;

  const { createApiKey, loading, error, clearError } = useApiKeyStore();

  const initialFormState: CreateApiKeyRequest = {
    name: '',
    api_repository_id: repositoryId || 0, // Will be overwritten by actual repositoryId in onSubmit
    expires_at: null,
  };

  const validate = useCallback((values: CreateApiKeyRequest) => {
    const newErrors: FormValidationErrors<CreateApiKeyRequest> = {};
    if (!values.name.trim()) {
      newErrors.name = 'API Key Name is required.';
    }
    // Optional: Add more complex validation for expires_at if needed
    return newErrors;
  }, []);

  const { formData, errors, handleChange, handleSubmit, resetForm, isSubmitting } = useFormValidation(
    initialFormState,
    validate
  );

  useEffect(() => {
    // Clear API errors when component unmounts
    return () => {
      clearError();
    };
  }, [clearError]);

  const onSubmit = useCallback(async (formValues: CreateApiKeyRequest) => {
    if (!repositoryId) {
      return { _general: 'Repository ID not found in URL.' };
    }

    const payload: CreateApiKeyRequest = {
      ...formValues,
      api_repository_id: repositoryId,
    };

    const newApiKey = await createApiKey(repositoryId, payload) as unknown as ApiKey | null;
    if (newApiKey) {
      resetForm();
      onSuccess?.(newApiKey);
      return null; // Clear errors on success
    }
    return { _general: typeof error === 'string' ? error : (error as Error)?.message };
  }, [repositoryId, createApiKey, resetForm, onSuccess, error]);

  const handleDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    handleChange({
      target: { name: 'expires_at', value: value === '' ? null : value },
    } as React.ChangeEvent<HTMLInputElement>);
  }, [handleChange]);

  if (repositoryId === undefined) {
    return <ErrorMessage message="Invalid Repository ID provided." />;
  }

  return (
    <Card className="p-6 max-w-lg mx-auto">
      <h2 className="text-2xl font-semibold text-gray-900 mb-6">Generate New API Key</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label htmlFor="name">API Key Name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            placeholder="e.g., My Production Key"
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>
        <div>
          <Label htmlFor="expires_at">Expires At (Optional)</Label>
          <Input
            id="expires_at"
            name="expires_at"
            type="date"
            value={formData.expires_at || ''}
            onChange={handleDateChange}
            error={errors.expires_at}
            disabled={isSubmitting || loading === 'loading'}
          />
          <p className="text-sm text-gray-500 mt-1">Leave blank for no expiration.</p>
        </div>

        {(errors._general || error) && (
          <ErrorMessage 
            message={errors._general || (typeof error === 'string' ? error : (error as Error)?.message)} 
            className="mt-4" 
          />
        )}

        <div className="flex justify-end space-x-3 mt-6">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting || loading === 'loading'}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting || loading === 'loading'}>{
            (isSubmitting || loading === 'loading') && <Spinner size="sm" className="mr-2" />}
            Generate Key
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default GenerateApiKeyForm;