import React from 'react';
import { createBrowserRouter, RouterProvider, Link, Navigate, useParams, useNavigate } from 'react-router-dom';

// Layouts
import AuthLayout from '../components/layout/AuthLayout';
import MainLayout from '../components/layout/MainLayout';

// Auth Components
import { LoginForm } from '../components/auth/LoginForm';
import { SignupForm } from '../components/auth/SignupForm';

// API Repository Components
import ApiRepositoryForm from '../components/api-repository/ApiRepositoryForm';
import ApiRepositoryCard from '../components/api-repository/ApiRepositoryCard';

// API Key Components
import GenerateApiKeyForm from '../components/api-key/GenerateApiKeyForm';
import ApiKeyTable from '../components/api-key/ApiKeyTable';

// Dashboard Components
import UsageLogTable from '../components/dashboard/UsageLogTable';
import UsageMetricsCard from '../components/dashboard/UsageMetricsCard';

// UI Components
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Spinner } from '../components/ui/Spinner';
import { ErrorMessage } from '../components/ui/ErrorMessage';

// Protected Route
import ProtectedRoute from './ProtectedRoute';

// Store hooks
import { useApiRepositoryStore } from '../store/apiRepositoryStore';
import { useAuth } from '../hooks/useAuth';

// Placeholder Page Components
const DashboardPage: React.FC = () => {
  return (
    <div className="p-4 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
      <UsageMetricsCard />
      <Card className="p-6">
        <h2 className="text-2xl font-semibold mb-4 text-gray-700">Recent API Usage</h2>
        <UsageLogTable />
      </Card>
    </div>
  );
};

const ApiRepositoryListPage: React.FC = () => {
  const { repositories, loading, error, fetchApiRepositories, clearError } = useApiRepositoryStore();
  const { isAuthenticated } = useAuth();

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchApiRepositories();
    }
    return () => {
      clearError();
    };
  }, [isAuthenticated, fetchApiRepositories, clearError]);

  if (loading === 'loading') {
    return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
  }

  if (error) {
    return <ErrorMessage message={error.message || "Failed to load API repositories."} />;
  }

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">API Repositories</h1>
        <Link to="/repositories/create">
          <Button>Create New Repository</Button>
        </Link>
      </div>
      {repositories.length === 0 ? (
        <p className="text-gray-600">No API repositories found. Start by creating one!</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {repositories.map((repo) => (
            <ApiRepositoryCard key={repo.id} repository={repo} />
          ))}
        </div>
      )}
    </div>
  );
};

const CreateApiRepositoryPage: React.FC = () => {
  const navigate = useNavigate();
  const handleSuccess = (repositoryId: number) => {
    navigate(`/repositories/${repositoryId}`);
  };
  const handleCancel = () => {
    navigate('/repositories');
  };
  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Create New API Repository</h1>
      <ApiRepositoryForm onSuccess={handleSuccess} onCancel={handleCancel} />
    </div>
  );
};

const EditApiRepositoryPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const id = repositoryId ? parseInt(repositoryId, 10) : undefined;
  const navigate = useNavigate();

  const { repositories, loading, error, fetchApiRepositories, clearError } = useApiRepositoryStore();
  const repository = React.useMemo(() => repositories.find(repo => repo.id === id), [repositories, id]);

  React.useEffect(() => {
    if (id && !repository) {
      fetchApiRepositories();
    }
    return () => {
      clearError();
    };
  }, [id, repository, fetchApiRepositories, clearError]);

  if (loading === 'loading') {
    return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
  }

  if (error) {
    return <ErrorMessage message={error.message || "Failed to load API repository for editing."} />;
  }

  if (!repository) {
    return <ErrorMessage message="API Repository not found." />;
  }

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Edit API Repository: {repository.name}</h1>
      <ApiRepositoryForm repository={repository} onSuccess={() => navigate(`/repositories/${id}`)} onCancel={() => navigate(`/repositories/${id}`)} />
    </div>
  );
};

const ApiRepositoryDetailPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const id = repositoryId ? parseInt(repositoryId, 10) : undefined;
  const navigate = useNavigate();

  const { repositories, loading, error, fetchApiRepositories, clearError } = useApiRepositoryStore();
  const repository = React.useMemo(() => repositories.find(repo => repo.id === id), [repositories, id]);

  React.useEffect(() => {
    if (id && !repository) {
      fetchApiRepositories();
    }
    return () => {
      clearError();
    };
  }, [id, repository, fetchApiRepositories, clearError]);

  if (loading === 'loading') {
    return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
  }

  if (error) {
    return <ErrorMessage message={error.message || "Failed to load API repository details."} />;
  }

  if (!repository) {
    return <ErrorMessage message="API Repository not found." />;
  }

  const handleEdit = () => {
    navigate(`/repositories/${id}/edit`);
  };

  const handleDelete = (repoId: number) => {
    console.log(`Delete repository with ID: ${repoId}`);
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">{repository.name}</h1>
        <Button onClick={handleEdit}>Edit Repository</Button>
      </div>

      <ApiRepositoryCard repository={repository} onEdit={handleEdit} onDelete={handleDelete} />

      <Card className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-700">API Keys</h2>
          <Link to={`/repositories/${id}/api-keys/generate`}>
            <Button>Generate New API Key</Button>
          </Link>
        </div>
        <ApiKeyTable />
      </Card>

      <Card className="p-6">
        <h2 className="text-2xl font-semibold text-gray-700">Usage Logs</h2>
        <UsageLogTable />
      </Card>
    </div>
  );
};

const GenerateApiKeyPage: React.FC = () => {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const id = repositoryId ? parseInt(repositoryId, 10) : undefined;
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate(`/repositories/${id}`);
  };
  const handleCancel = () => {
    navigate(`/repositories/${id}`);
  };

  if (!id) {
    return <ErrorMessage message="Repository ID is missing." />;
  }

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">Generate API Key</h1>
      <GenerateApiKeyForm onSuccess={handleSuccess} onCancel={handleCancel} repositoryId={id} />
    </div>
  );
};

const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { 
        index: true,
        element: <ProtectedRoute><Navigate to="/dashboard" replace /></ProtectedRoute>,
      },
      {
        path: 'dashboard',
        element: <ProtectedRoute><DashboardPage /></ProtectedRoute>,
      },
      {
        path: 'repositories',
        element: <ProtectedRoute><ApiRepositoryListPage /></ProtectedRoute>,
      },
      {
        path: 'repositories/create',
        element: <ProtectedRoute><CreateApiRepositoryPage /></ProtectedRoute>,
      },
      {
        path: 'repositories/:repositoryId',
        element: <ProtectedRoute><ApiRepositoryDetailPage /></ProtectedRoute>,
      },
      {
        path: 'repositories/:repositoryId/edit',
        element: <ProtectedRoute><EditApiRepositoryPage /></ProtectedRoute>,
      },
      {
        path: 'repositories/:repositoryId/api-keys/generate',
        element: <ProtectedRoute><GenerateApiKeyPage /></ProtectedRoute>,
      },
    ],
  },
  {
    path: '/',
    element: <AuthLayout />,
    children: [
      {
        path: 'login',
        element: <LoginForm />,
      },
      {
        path: 'signup',
        element: <SignupForm />,
      },
    ],
  },
  {
    path: '*',
    element: <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-800">
                <h1 className="text-6xl font-bold mb-4">404</h1>
                <p className="text-xl mb-8">Page Not Found</p>
                <Link to="/" className="text-blue-600 hover:underline">Go to Home</Link>
             </div>,
  },
]);

export const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};