import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import ApiKeyTable from '../../components/api-key/ApiKeyTable';
import GenerateApiKeyForm from '../../components/api-key/GenerateApiKeyForm';
import { useApiKeyStore } from '../../store/apiKeyStore';
import { useAuth } from '../../hooks/useAuth';
import { ApiKey } from '../../types/api-key';

const ApiKeyManagementPage: React.FC = () => {
  const { repositoryId: repositoryIdParam } = useParams<{ repositoryId: string }>();
  const repositoryId = repositoryIdParam ? parseInt(repositoryIdParam, 10) : undefined;

  const {
    fetchApiKeys,
    clearError,
  } = useApiKeyStore();

  const { user } = useAuth();

  const [showGenerateForm, setShowGenerateForm] = useState(false);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const handleGenerateSuccess = useCallback((newApiKey: ApiKey) => {
    setShowGenerateForm(false);
    if (repositoryId) {
      fetchApiKeys(repositoryId);
    }
    console.log('New API Key generated:', newApiKey.key);
  }, [repositoryId, fetchApiKeys]);

  const handleCancelGenerate = useCallback(() => {
    setShowGenerateForm(false);
  }, []);

  if (!repositoryId) {
    return (
      <ErrorMessage message="Repository ID is missing. Please navigate from a valid repository page." />
    );
  }

  const canGenerateKeys = !!user;

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">API Key Management</h1>

      <Card className="mb-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-700">API Keys for Repository {repositoryId}</h2>
          {canGenerateKeys && (
            <Button onClick={() => setShowGenerateForm(true)} variant="primary">
              Generate New API Key
            </Button>
          )}
        </div>

        {showGenerateForm && (
          <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <h3 className="text-xl font-semibold mb-4 text-gray-700">Generate API Key</h3>
            <GenerateApiKeyForm
              onSuccess={handleGenerateSuccess}
              onCancel={handleCancelGenerate}
            />
          </div>
        )}

        <ApiKeyTable />
      </Card>
    </div>
  );
};

export default ApiKeyManagementPage;