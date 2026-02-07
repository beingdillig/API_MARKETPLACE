import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

import { useApiRepositoryStore } from '../../store/apiRepositoryStore';
import { useAuth } from '../../hooks/useAuth';

import { Spinner } from '../../components/ui/Spinner';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

import { ApiRepositoryCard } from '../../components/api-repository/ApiRepositoryCard';
import ApiKeyTable from '../../components/api-key/ApiKeyTable';
import UsageLogTable from '../../components/dashboard/UsageLogTable';

const ApiDetailPage: React.FC = () => {
  const { repositoryId: repositoryIdParam } = useParams<{ repositoryId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const repositoryId = repositoryIdParam ? parseInt(repositoryIdParam, 10) : undefined;

  const {
    currentRepository,
    loading,
    error,
    fetchRepositoryById,
    deleteRepository,
    clearError,
  } = useApiRepositoryStore();

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (repositoryId) {
      fetchRepositoryById(repositoryId);
    }
    return () => {
      clearError(); // Clear any errors when component unmounts
    };
  }, [repositoryId, fetchRepositoryById, clearError]);

  const isOwner = isAuthenticated && currentRepository && user?.id === currentRepository.owner_id;

  const handleEdit = useCallback(() => {
    if (currentRepository) {
      navigate(`/repositories/${currentRepository.id}/edit`);
    }
  }, [currentRepository, navigate]);

  const handleDeleteClick = useCallback(() => {
    setShowDeleteModal(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (repositoryId) {
      await deleteRepository(repositoryId);
      setShowDeleteModal(false);
      // Check the store's error state after the action to determine success
      if (!useApiRepositoryStore.getState().error) {
        navigate('/repositories'); // Navigate back to list after successful deletion
      }
    }
  }, [repositoryId, deleteRepository, navigate]);

  const closeDeleteModal = useCallback(() => {
    setShowDeleteModal(false);
  }, []);

  if (loading === 'loading' && !currentRepository) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="lg" />
      </div>
    );
  }

  let errorMessage = 'Failed to load API repository.';
  if (typeof error === 'string') {
    errorMessage = error;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  } else if (error) {
    errorMessage = JSON.stringify(error);
  }

  if (error) {
    return (
      <div className="container mx-auto p-4">
        <ErrorMessage message={errorMessage} />
        <Button onClick={() => navigate('/repositories')} className="mt-4">
          Back to Repositories
        </Button>
      </div>
    );
  }

  if (!currentRepository) {
    return (
      <div className="container mx-auto p-4 text-center">
        <ErrorMessage message="API Repository not found." />
        <Button onClick={() => navigate('/repositories')} className="mt-4">
          Back to Repositories
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-gray-800 dark:text-white">
        {currentRepository.name}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <ApiRepositoryCard repository={currentRepository} />
        </div>
        <Card className="p-6 flex flex-col space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">Actions</h2>
          {isOwner && (
            <>
              <Button variant="secondary" onClick={handleEdit}>
                Edit Repository
              </Button>
              <Button variant="danger" onClick={handleDeleteClick}>
                Delete Repository
              </Button>
            </>
          )}
          <Link to={`/repositories/${currentRepository.id}/api-keys/generate`}>
            <Button variant="primary" className="w-full">
              Generate API Key
            </Button>
          </Link>
        </Card>
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-4">API Keys</h2>
        <ApiKeyTable repositoryId={currentRepository.id} />
      </div>

      <div>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-4">Usage Logs</h2>
        <UsageLogTable repositoryId={currentRepository.id} />
      </div>

      <Modal
        isOpen={showDeleteModal}
        onClose={closeDeleteModal}
        title="Confirm Deletion"
        footerContent={
          <div className="flex justify-end space-x-2">
            <Button variant="secondary" onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} isLoading={loading === 'loading'}>
              Delete
            </Button>
          </div>
        }
      >
        <p className="text-gray-700 dark:text-gray-300">
          Are you sure you want to delete the API repository "{currentRepository.name}"? This action cannot be undone.
        </p>
        {error && <ErrorMessage message={errorMessage} className="mt-4" />}
      </Modal>
    </div>
  );
};

export default ApiDetailPage;