import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

export const Navbar: React.FC = () => {
  const { isAuthenticated, user } = useAuth(); // From context, for general auth status
  const { logout, loading: authLoading } = useAuthStore(); // From store, for logout action and its loading state

  const handleLogout = async () => {
    await logout();
    // AuthProvider/Router will handle redirection based on isAuthenticated change
  };

  return (
    <nav className="bg-gray-800 p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo/Brand */}
        <Link to="/" className="text-white text-2xl font-bold hover:text-gray-300 transition-colors duration-200">
          API Marketplace
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center space-x-6">
          <NavLink
            to="/repositories"
            className={({ isActive }) =>
              `text-gray-300 hover:text-white transition-colors duration-200 ${isActive ? 'text-white font-semibold' : ''}`
            }
          >
            Repositories
          </NavLink>

          {isAuthenticated && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `text-gray-300 hover:text-white transition-colors duration-200 ${isActive ? 'text-white font-semibold' : ''}`
              }
            >
              Dashboard
            </NavLink>
          )}
        </div>

        {/* Auth/User Actions */}
        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              <span className="text-gray-300 hidden md:block">Hello, {user?.name || user?.email}!</span>
              <Button
                onClick={handleLogout}
                variant="secondary"
                size="sm"
                disabled={authLoading === 'loading'}
                className="flex items-center"
              >
                {authLoading === 'loading' && <Spinner size="sm" className="mr-2" />}
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/signup">
                <Button variant="primary" size="sm">
                  Sign Up
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
