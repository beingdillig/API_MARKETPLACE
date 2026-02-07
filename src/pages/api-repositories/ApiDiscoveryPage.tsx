import React, { useEffect, useState, useCallback } from 'react';
import { ApiRepositoryCard } from '../../components/api-repository/ApiRepositoryCard';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useApiRepositoryStore } from '../../store/apiRepositoryStore';
import { ApiRepository } from '../../types/api-repository';
import { ID } from '../../types/common';

const ApiDiscoveryPage: React.FC = () => {
  const { repositories, loading, error, fetchRepositories, clearError } = useApiRepositoryStore();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(12); // Display 12 cards per page

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1); // Reset to first page on search query change
  }, []);

  const fetchRepos = useCallback(async () => {
    await fetchRepositories(currentPage, perPage, searchQuery);
  }, [currentPage, perPage, searchQuery, fetchRepositories]);

  useEffect(() => {
    fetchRepos();
    return () => {
      clearError(); // Clear any errors when component unmounts
    };
  }, [fetchRepos, clearError]);

  // Basic pagination heuristics due to store not exposing full pagination metadata (meta, links)
  // Assumes backend returns fewer than `perPage` items on the last page, or an empty array if no more.
  const hasMore = repositories.length === perPage; 
  const hasPrevious = currentPage > 1;

  const handleNextPage = useCallback(() => {
    if (hasMore) {
      setCurrentPage((prev) => prev + 1);
    }
  }, [hasMore]);

  const handlePrevPage = useCallback(() => {
    if (hasPrevious) {
      setCurrentPage((prev) => Math.max(1, prev - 1));
    }
  }, [hasPrevious]);

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Discover APIs</h1>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <Input
          type="text"
          placeholder="Search repositories by name or description..."
          value={searchQuery}
          onChange={handleSearchChange}
          className="flex-grow"
        />
      </div>

      {loading === 'loading' && (
        <div className="flex justify-center items-center h-64">
          <Spinner size="lg" />
        </div>
      )}

      {error && (
        <ErrorMessage message={error.message || 'Failed to load API repositories.'} className="mb-4" />
      )}

      {!loading && !error && repositories.length === 0 && (
        <p className="text-center text-gray-600 text-lg mt-8">
          No API repositories found. Try adjusting your search.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {repositories.map((repo) => (
          <ApiRepositoryCard key={repo.id} repository={repo} />
        ))}
      </div>

      {/* Basic Pagination Controls */}
      {!loading && !error && (
        <div className="flex justify-center items-center gap-4 mt-8">
          <Button onClick={handlePrevPage} disabled={!hasPrevious || loading === 'loading'} variant="secondary">
            Previous
          </Button>
          <span className="text-gray-700">Page {currentPage}</span>
          <Button onClick={handleNextPage} disabled={!hasMore || loading === 'loading'} variant="secondary">
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default ApiDiscoveryPage;
