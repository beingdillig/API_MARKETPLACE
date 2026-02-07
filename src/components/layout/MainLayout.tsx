import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../ui/Navbar';
import { Sidebar } from '../ui/Sidebar';
import { AuthProvider } from '../../context/AuthContext';

const MainLayout: React.FC = () => {
  return (
    <AuthProvider> {/* AuthProvider must be inside Router context, wrapping the main layout content */}
      <div className="min-h-screen bg-gray-100 flex flex-col">
        <Navbar />
        <div className="flex flex-1">
          <Sidebar />
          <main className="flex-1 p-6 overflow-auto">
            <Outlet /> {/* Renders the child route components */}
          </main>
        </div>
      </div>
    </AuthProvider>
  );
};

export default MainLayout;
