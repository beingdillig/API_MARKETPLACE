import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

export const Sidebar: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { logout, loading: authLoading } = useAuthStore();

  const handleLogout = async () => {
    await logout();
  };

  // Define navigation items for authenticated users
  const navItems = [
    { name: 'Dashboard', path: '/dashboard' },
    { name: 'API Repositories', path: '/repositories' },
    { name: 'My API Keys', path: '/api-keys' },
    { name: 'Usage Logs', path: '/usage-logs' },
    // Add more navigation items as the application grows
  ];

  return (
    <aside className="flex flex-col h-screen w-64 bg-gray-800 text-white shadow-lg">
      <div className="p-6 border-b border-gray-700">
        <Link to="/" className="text-2xl font-bold text-indigo-400 hover:text-indigo-300 transition-colors duration-200">
          API Marketplace
        </Link>
      </div>

      <nav className="flex-grow p-4 space-y-2">
        {isAuthenticated ? (
          <>
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center p-3 rounded-lg text-gray-300 hover:bg-gray-700 hover:text-white transition-colors duration-200 ${isActive ? 'bg-indigo-600 text-white' : ''}`
                }
              >
                {/* Placeholder for icons, replace with actual icons later */}
                <span className="mr-3">
                  {item.name === 'Dashboard' && '📊'}
                  {item.name === 'API Repositories' && '📦'}
                  {item.name === 'My API Keys' && '🔑'}
                  {item.name === 'Usage Logs' && '📈'}
                </span>
                <span>{item.name}</span>
              </NavLink>
            ))}
          </>
        ) : (
          <p className="text-gray-400 text-sm p-3">Please log in to access features.</p>
        )}
      </nav>

      {isAuthenticated && ( /* User profile and logout button only if authenticated */
        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center mb-4">
            <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-semibold mr-3">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <p className="font-medium text-white">{user?.name || 'User'}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            disabled={authLoading === 'loading'}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            {authLoading === 'loading' && <Spinner className="mr-2 h-4 w-4 text-white" />}
            Logout
          </Button>
        </div>
      )}
    </aside>
  );
};
