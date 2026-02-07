import React, { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { Card } from '../ui/Card';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Spinner } from '../ui/Spinner';
import { MarkdownEditor } from '../ui/MarkdownEditor';

import { ApiRepository, CreateApiRepositoryRequest, UpdateApiRepositoryRequest } from '../../types/api-repository';
import { ID, FormValidationErrors } from '../../types/common';
import useFormValidation from '../../hooks/useFormValidation';
import { useApiRepositoryStore } from '../../store/apiRepositoryStore';

interface ApiRepositoryFormProps {
  repository?: ApiRepository; // Optional: for editing an existing repository
  onSuccess?: (repositoryId: ID) => void; // Callback after successful creation/update
  onCancel?: () => void; // Callback for cancel action
}

const ApiRepositoryForm: React.FC<ApiRepositoryFormProps> = ({ repository, onSuccess, onCancel }) => {
  const navigate = useNavigate();
  const {
    createRepository,
    updateRepository,
    loading,
    error: apiError,
    clearError,
  } = useApiRepositoryStore();

  const initialFormState = {
    name: repository?.name || '',
    description: repository?.description || '',
    base_url: repository?.base_url || '',
    documentation_markdown: repository?.documentation_markdown || '',
    openapi_spec: repository?.openapi_spec || '',
    tags: repository?.tags?.join(', ') || '', // Convert array to comma-separated string
    visibility: repository?.visibility || 'public',
  };

  type FormData = typeof initialFormState;

  const validate = useCallback((values: FormData) => {
    const newErrors: FormValidationErrors<FormData> = {};
    if (!values.name) {
      newErrors.name = 'Repository name is required.';
    }
    if (!values.description) {
      newErrors.description = 'Description is required.';
    }
    if (!values.base_url) {
      newErrors.base_url = 'Base URL is required.';
    } else if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(values.base_url)) {
      newErrors.base_url = 'Invalid Base URL format.';
    }
    if (values.documentation_markdown && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(values.documentation_markdown)) {
      newErrors.documentation_markdown = 'Invalid Documentation URL format.';
    }
    return newErrors;
  }, []);

  const {
    formData,
    setFormData,
    errors,
    setErrors,
    handleChange,
    handleSubmit,
    isSubmitting,
  } = useFormValidation<FormData>(initialFormState, validate);

  // Effect to clear API errors when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  // Effect to set general form error if an API error occurs
  useEffect(() => {
    if (apiError) {
      setErrors((prevErrors: FormValidationErrors<FormData>) => ({ ...prevErrors, _general: apiError.message }));
    } else {
      // Clear general error if apiError becomes null (e.g., after successful submission or manual clear)
      setErrors((prevErrors: FormValidationErrors<FormData>) => {
        const { _general, ...rest } = prevErrors;
        return rest;
      });
    }
  }, [apiError, setErrors]);

  const onSubmit = useCallback(async () => {
    clearError(); // Clear previous API errors before new submission

    const tagsArray = formData.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');

    const requestData: CreateApiRepositoryRequest = {
      name: formData.name,
      description: formData.description,
      base_url: formData.base_url,
      documentation_markdown: formData.documentation_markdown || undefined,
      openapi_spec: formData.openapi_spec || undefined,
      tags: tagsArray,
      visibility: formData.visibility,
    };

    try {
      let resultRepository: ApiRepository | null = null;
      if (repository) {
        // Update existing repository
        resultRepository = await updateRepository(repository.id, requestData as UpdateApiRepositoryRequest);
      } else {
        // Create new repository
        resultRepository = await createRepository(requestData);
      }

      if (resultRepository) {
        onSuccess?.(resultRepository.id);
        navigate(`/repositories/${resultRepository.id}`); // Navigate to the new/updated repository page
      }
    } catch (err) {
      // Error handled by Zustand store and useEffect above
      console.error('Form submission error:', err);
    }
  }, [formData, repository, createRepository, updateRepository, onSuccess, navigate, clearError]);

  const handleMarkdownChange = useCallback((field: keyof FormData, value: string) => {
    setFormData((prev: FormData) => ({ ...prev, [field]: value }));
    setErrors((prev: FormValidationErrors<FormData>) => ({ ...prev, [field]: undefined })); // Clear error for this field
  }, [setFormData, setErrors]);

  const handleVisibilityChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, visibility: e.target.value as 'public' | 'private' }));
  }, [setFormData]);

  return (
    <Card className="p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-semibold mb-6 text-gray-800">
        {repository ? 'Edit API Repository' : 'Create New API Repository'}
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {errors._general && <ErrorMessage message={errors._general} />}

        <div>
          <Label htmlFor="name">Repository Name</Label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
            placeholder="e.g., My Awesome API"
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <MarkdownEditor
            name="description"
            value={formData.description}
            onChange={(value) => handleMarkdownChange('description', value)}
            error={errors.description}
            placeholder="Provide a detailed description of your API..."
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>

        <div>
          <Label htmlFor="base_url">Base URL</Label>
          <Input
            id="base_url"
            name="base_url"
            value={formData.base_url}
            onChange={handleChange}
            error={errors.base_url}
            placeholder="e.g., https://api.example.com/v1"
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>

        <div>
          <Label htmlFor="documentation_markdown">Documentation URL (Optional)</Label>
          <Input
            id="documentation_markdown"
            name="documentation_markdown"
            value={formData.documentation_markdown}
            onChange={handleChange}
            error={errors.documentation_markdown}
            placeholder="e.g., https://docs.example.com/my-api"
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>

        <div>
          <Label htmlFor="openapi_spec">OpenAPI Specification (YAML/JSON content, Optional)</Label>
          <MarkdownEditor
            name="openapi_spec"
            value={formData.openapi_spec}
            onChange={(value) => handleMarkdownChange('openapi_spec', value)}
            error={errors.openapi_spec}
            placeholder="Paste your OpenAPI (Swagger) YAML or JSON content here..."
            disabled={isSubmitting || loading === 'loading'}
            rows={10}
          />
        </div>

        <div>
          <Label htmlFor="tags">Tags (Comma-separated)</Label>
          <Input
            id="tags"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            error={errors.tags}
            placeholder="e.g., payments, e-commerce, financial"
            disabled={isSubmitting || loading === 'loading'}
          />
        </div>

        <div>
          <Label>Visibility</Label>
          <div className="mt-2 flex space-x-4">
            <div className="flex items-center">
              <Input
                type="radio"
                id="visibility-public"
                name="visibility"
                value="public"
                checked={formData.visibility === 'public'}
                onChange={handleVisibilityChange}
                className="h-4 w-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                disabled={isSubmitting || loading === 'loading'}
              />
              <Label htmlFor="visibility-public" className="ml-2 text-gray-700">
                Public
              </Label>
            </div>
            <div className="flex items-center">
              <Input
                type="radio"
                id="visibility-private"
                name="visibility"
                value="private"
                checked={formData.visibility === 'private'}
                onChange={handleVisibilityChange}
                className="h-4 w-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                disabled={isSubmitting || loading === 'loading'}
              />
              <Label htmlFor="visibility-private" className="ml-2 text-gray-700">
                Private
              </Label>
            </div>
          </div>
          {errors.visibility && <ErrorMessage message={errors.visibility} />}
        </div>

        <div className="flex justify-end space-x-4">
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSubmitting || loading === 'loading'}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting || loading === 'loading'}> 
            {(isSubmitting || loading === 'loading') && <Spinner size="sm" className="mr-2" />}
            {repository ? 'Update Repository' : 'Create Repository'}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default ApiRepositoryForm;