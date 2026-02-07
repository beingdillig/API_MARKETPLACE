import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Table, Column } from '../ui/Table';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { ErrorMessage } from '../ui/ErrorMessage';
import { Modal } from '../ui/Modal';
import { ApiKey, ApiKeyStatus } from '../../types/api-key';
import { ID } from '../../types/common';
import { useApiKeyStore } from '../../store/apiKeyStore';
import { useAuth } from '../../hooks/useAuth';

interface ApiKeyTableProps {
  // repositoryId is obtained from useParams, so no prop needed
}

const ApiKeyTable: React.FC<ApiKeyTableProps> = () => {
  const { repositoryId: repositoryIdParam } = useParams<{ repositoryId: string }>();
  const repositoryId: ID | undefined = repositoryIdParam ? parseInt(repositoryIdParam, 10) : undefined;

  const {
    apiKeys,
    loading,
    error,
    fetchApiKeys,
    revokeApiKey,
    deleteApiKey,
    clearError,
  } = useApiKeyStore();

  const { user } = useAuth(); // Get current authenticated user

  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedApiKey, setSelectedApiKey] = useState<ApiKey | null>(null);

  // Fetch API keys when component mounts or repositoryId changes
  useEffect(() => {
    if (repositoryId) {
      fetchApiKeys(repositoryId, 1, 100); // Fetch all keys for simplicity, or implement pagination
    }
    return () => {
      clearError(); // Clear any errors when component unmounts
    };
  }, [repositoryId, fetchApiKeys, clearError]);

  const handleRevokeClick = useCallback((key: ApiKey) => {
    setSelectedApiKey(key);
    setShowRevokeModal(true);
  }, []);

  const handleDeleteClick = useCallback((key: ApiKey) => {
    setSelectedApiKey(key);
    setShowDeleteModal(true);
  }, []);

  const closeModals = useCallback(() => {
    setShowRevokeModal(false);
    setShowDeleteModal(false);
    setSelectedApiKey(null);
  }, []);

  const confirmRevoke = useCallback(async () => {
    if (selectedApiKey && repositoryId) {
      await revokeApiKey(repositoryId, selectedApiKey.id);
      closeModals();
      // Re-fetch keys only if the revoke operation was successful (no error in store)
      if (!useApiKeyStore.getState().error) {
        fetchApiKeys(repositoryId, 1, 100);
      }
    }
  }, [selectedApiKey, repositoryId, revokeApiKey, fetchApiKeys, closeModals]);

  const confirmDelete = useCallback(async () => {
    if (selectedApiKey && repositoryId) {
      await deleteApiKey(repositoryId, selectedApiKey.id);
      closeModals();
      // Re-fetch keys only if the delete operation was successful (no error in store)
      if (!useApiKeyStore.getState().error) {
        fetchApiKeys(repositoryId, 1, 100);
      }
    }
  }, [selectedApiKey, repositoryId, deleteApiKey, fetchApiKeys, closeModals]);

  const columns: Column<ApiKey>[] = [
    {
      header: 'Name',
      accessor: 'name',
      className: 'font-medium text-gray-900',
    },
    {
      header: 'Key',
      render: (key) => (
        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
          {key.key ? `${key.key.substring(0, 8)}...${key.key.substring(key.key.length - 4)}` : 'N/A'}
        </span>
      ),
    },
    {
      header: 'Status',
      render: (key) => (
        <span
          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
            key.status === ApiKeyStatus.ACTIVE
              ? 'bg-green-100 text-green-800'
              : key.status === ApiKeyStatus.REVOKED
              ? 'bg-red-100 text-red-800'
              : 'bg-yellow-100 text-yellow-800'
          }`}
        >
          {key.status}
        </span>
      ),
    },
    {
      header: 'Created At',
      render: (key) => new Date(key.created_at).toLocaleDateString(),
    },
    {
      header: 'Expires At',
      render: (key) =>
        key.expires_at ? new Date(key.expires_at).toLocaleDateString() : 'Never',
    },
    {
      header: 'Actions',
      render: (key) => {
        // Only allow actions if the current user is the owner of the API key
        const isOwner = user && user.id === key.user_id;
        const isRevoked = key.status === ApiKeyStatus.REVOKED;
        const isLoadingAction = loading === 'loading' && selectedApiKey?.id === key.id;

        return (
          <div className="flex space-x-2">
            {isOwner && !isRevoked && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleRevokeClick(key)}
                disabled={isLoadingAction}
              >
                {isLoadingAction ? <Spinner size="sm" /> : 'Revoke'}
              </Button>
            )}
            {isOwner && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleDeleteClick(key)}
                disabled={isLoadingAction}
              >
                {isLoadingAction ? <Spinner size="sm" /> : 'Delete'}
              </Button>
            )}
          </div>
        );
      },
      className: 'text-right',
    },
  ];

  if (!repositoryId) {
    return <ErrorMessage message="Repository ID is missing from the URL." />; 
  }

  if (loading === 'loading' && apiKeys.length === 0) {
    return (
      <div className="flex justify-center items-center p-4">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error || 'Failed to load API keys.'} />;
  }

  return (
    <div className="p-4 bg-white shadow rounded-lg">
      <h2 className="text-2xl font-semibold mb-4 text-gray-800">API Keys</h2>
      {apiKeys.length === 0 ? (
        <p className="text-gray-600">No API keys found for this repository.</p>
      ) : (
        <Table<ApiKey>
          columns={columns}
          data={apiKeys}
          rowKeyExtractor={(row) => row.id}
          className="min-w-full divide-y divide-gray-200"
        />
      )}

      {/* Revoke API Key Modal */}
      <Modal
        isOpen={showRevokeModal}
        onClose={closeModals}
        title="Revoke API Key"
        description={`Are you sure you want to revoke the API key "${selectedApiKey?.name}"? This action cannot be undone.`}
      >
        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="secondary" onClick={closeModals}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmRevoke} disabled={loading === 'loading'}>
            {loading === 'loading' ? <Spinner size="sm" /> : 'Revoke'}
          </Button>
        </div>
      </Modal>

      {/* Delete API Key Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={closeModals}
        title="Delete API Key"
        description={`Are you sure you want to delete the API key "${selectedApiKey?.name}"? This action cannot be undone.`}
      >
        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="secondary" onClick={closeModals}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={loading === 'loading'}>
            {loading === 'loading' ? <Spinner size="sm" /> : 'Delete'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default ApiKeyTable;