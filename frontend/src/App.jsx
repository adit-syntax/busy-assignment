import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AlertsPage } from './pages/AlertsPage.jsx';
import { BulkRentPage } from './pages/BulkRentPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RequestDetailPage } from './pages/RequestDetailPage.jsx';
import { RequestsPage } from './pages/RequestsPage.jsx';
import { UnitDetailPage } from './pages/UnitDetailPage.jsx';
import { UnitsPage } from './pages/UnitsPage.jsx';

function RequireAuth({ children, managerOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50 text-sm text-ink/50">
        Loading session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (managerOnly && user.role !== 'MANAGER') {
    return <Navigate to="/requests" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route
              path="/units"
              element={
                <RequireAuth managerOnly>
                  <UnitsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/units/:id"
              element={
                <RequireAuth managerOnly>
                  <UnitDetailPage />
                </RequireAuth>
              }
            />
            <Route path="/requests" element={<RequestsPage />} />
            <Route path="/requests/:id" element={<RequestDetailPage />} />
            <Route
              path="/rent-bulk"
              element={
                <RequireAuth managerOnly>
                  <BulkRentPage />
                </RequireAuth>
              }
            />
            <Route
              path="/alerts"
              element={
                <RequireAuth managerOnly>
                  <AlertsPage />
                </RequireAuth>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
