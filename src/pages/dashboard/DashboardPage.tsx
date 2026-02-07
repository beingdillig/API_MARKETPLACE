import React from 'react';
import { UsageMetricsCard } from '../../components/dashboard/UsageMetricsCard';
import { UsageLogTable } from '../../components/dashboard/UsageLogTable';
import { Card } from '../../components/ui/Card';

const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <UsageMetricsCard />
      </div>

      <Card className="p-6">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">Recent API Usage</h2>
        <UsageLogTable />
      </Card>
    </div>
  );
};

export default DashboardPage;
