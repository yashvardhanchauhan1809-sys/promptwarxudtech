import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const WorkspacePage = lazy(() => import('./pages/WorkspacePage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const IncidentDetailPage = lazy(() => import('./pages/IncidentDetailPage'));
const VerificationPage = lazy(() => import('./pages/VerificationPage'));
const AboutPrivacyPage = lazy(() => import('./pages/AboutPrivacyPage'));

function PageLoader() {
  return (
    <div role="status" className="py-12 text-center text-sm text-slate-600">
      Loading view...
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/incidents/:id" element={<IncidentDetailPage />} />
            <Route path="/verification" element={<VerificationPage />} />
            <Route path="/verification/:id" element={<VerificationPage />} />
            <Route path="/about" element={<AboutPrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
