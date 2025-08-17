import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardMock } from '@/hooks/useDashboard';
import Layout from '@/components/ui/Layout';
import StatsCards from '@/components/dashboard/StatsCards';
import DashboardOverview from '@/components/dashboard/DashboardOverview';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { data: dashboardData, isLoading, error } = useDashboardMock();

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600">Chargement de votre dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="text-center py-12">
          <div className="text-red-500 mb-4">❌</div>
          <h3 className="text-lg font-medium text-slate-900 mb-2">
            Erreur de chargement
          </h3>
          <p className="text-slate-600">
            Impossible de charger les données du dashboard.
          </p>
        </div>
      </Layout>
    );
  }

  if (!dashboardData) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-slate-600">Aucune donnée disponible.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Bonjour {user?.prenom} ! 👋
          </h1>
          <p className="text-slate-600 mt-1">
            Voici un aperçu de vos objectifs voyage et épargnes
          </p>
        </div>

        {/* Stats Cards */}
        <StatsCards stats={dashboardData.stats} />

        {/* Overview */}
        <DashboardOverview
          goals={dashboardData.objectifs_recents}
          recentSavings={dashboardData.epargnes_recentes.map(saving => ({
            _id: saving._id,
            montant: saving.montant_reel,
            date: saving.transactions[0]?.date || saving.createdAt,
            description: saving.transactions[0]?.description,
          }))}
          recommendations={dashboardData.recommandations}
        />
      </div>
    </Layout>
  );
};

export default DashboardPage;