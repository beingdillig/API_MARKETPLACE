import React from 'react';
import { useNavigate } from 'react-router-dom';
import ApiRepositoryForm from '../../components/api-repository/ApiRepositoryForm';
import { Card } from '../../components/ui/Card';
import { ID } from '../../types/common';

const CreateApiRepositoryPage: React.FC = () => {
  const navigate = useNavigate();

  const handleSuccess = (repositoryId: ID) => {
    navigate(`/repositories/${repositoryId}`);
  };

  const handleCancel = () => {
    navigate('/repositories');
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Create New API Repository</h1>
      <Card className="p-6">
        <ApiRepositoryForm
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      </Card>
    </div>
  );
};

export default CreateApiRepositoryPage;
