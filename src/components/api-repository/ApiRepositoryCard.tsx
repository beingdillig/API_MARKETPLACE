import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiRepository } from '../../types/api-repository';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';

interface ApiRepositoryCardProps {
  repository: ApiRepository;
  onEdit?: (repository: ApiRepository) => void;
  onDelete?: (repositoryId: number) => void;
}

export const ApiRepositoryCard: React.FC<ApiRepositoryCardProps> = ({
  repository,
  onEdit,
  onDelete,
}) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  // Check if the authenticated user is the owner of the repository
  const isOwner = isAuthenticated && user?.id === repository.userId;

  const handleViewDetails = () => {
    navigate(`/repositories/${repository.id}`);
  };

  return (
    <Card className="flex flex-col justify-between p-4 shadow-md hover:shadow-lg transition-shadow duration-200">
      <div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">{repository.name}</h3>
        <p className="text-sm text-gray-600 mb-3 line-clamp-3">{repository.description}</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {repository.tags.map((tag) => (
            <span
              key={tag}
              className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="text-sm text-gray-500 mb-1">
          <span className="font-medium">Base URL:</span>{' '}
          <a href={repository.base_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
            {repository.base_url}
          </a>
        </div>
        <div className="text-sm text-gray-500 mb-4">
          <span className="font-medium">Visibility:</span>{' '}
          <span className={`capitalize ${repository.visibility === 'public' ? 'text-green-600' : 'text-red-600'}`}>
            {repository.visibility}
          </span>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-4">
        {isOwner && onEdit && (
          <Button variant="secondary" onClick={() => onEdit(repository)} className="px-3 py-1 text-sm">
            Edit
          </Button>
        )}
        {isOwner && onDelete && (
          <Button variant="danger" onClick={() => onDelete(repository.id)} className="px-3 py-1 text-sm">
            Delete
          </Button>
        )}
        <Button onClick={handleViewDetails} className="px-3 py-1 text-sm">
          View Details
        </Button>
      </div>
    </Card>
  );
};