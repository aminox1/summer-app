import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import AuthPage from '@/pages/AuthPage';
import DashboardPage from '@/pages/DashboardPage';
import Layout from '@/components/ui/Layout';

// Pages temporaires pour les autres routes
const GoalsPage = () => (
  <Layout>
    <div className="text-center py-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">🎯 Objectifs Voyage</h1>
      <p className="text-slate-600">Cette page sera créée dans la prochaine étape</p>
    </div>
  </Layout>
);

const SavingsPage = () => (
  <Layout>
    <div className="text-center py-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">💰 Gestion des Épargnes</h1>
      <p className="text-slate-600">Cette page sera créée dans la prochaine étape</p>
    </div>
  </Layout>
);

const ProfilePage = () => (
  <Layout>
    <div className="text-center py-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">👤 Mon Profil</h1>
      <p className="text-slate-600">Cette page sera créée dans la prochaine étape</p>
    </div>
  </Layout>
);

// Configuration React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <div className="App">
            <Routes>
              {/* Route publique */}
              <Route path="/auth" element={<AuthPage />} />
              
              {/* Routes protégées */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/goals"
                element={
                  <ProtectedRoute>
                    <GoalsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/savings"
                element={
                  <ProtectedRoute>
                    <SavingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              
              {/* Redirection par défaut */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              
              {/* Page 404 */}
              <Route
                path="*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <div className="text-center py-12">
                        <h1 className="text-4xl font-bold text-slate-900 mb-4">404</h1>
                        <p className="text-slate-600 mb-4">Page non trouvée</p>
                        <p className="text-sm text-slate-500">
                          La page que vous cherchez n'existe pas.
                        </p>
                      </div>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>

            {/* Notifications Toast */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#fff',
                  color: '#374151',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
                },
                success: {
                  iconTheme: {
                    primary: '#22c55e',
                    secondary: '#fff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </div>
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;