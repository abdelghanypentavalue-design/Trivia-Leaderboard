import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthGuard } from './components/auth/AuthGuard';
import { Loading } from './components/ui/Loading';
import './lib/i18n';

// Admin pages
const LoginPage = lazy(() => import('./pages/admin/LoginPage'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const EventsPage = lazy(() => import('./pages/admin/EventsPage'));
const EventFormPage = lazy(() => import('./pages/admin/EventFormPage'));
const QuestionsPage = lazy(() => import('./pages/admin/QuestionsPage'));
const ResultsPage = lazy(() => import('./pages/admin/ResultsPage'));
const AdminResultsPage = lazy(() => import('./pages/admin/AdminResultsPage'));
const SettingsPage = lazy(() => import('./pages/admin/SettingsPage'));
const MediaPage = lazy(() => import('./pages/admin/MediaPage'));

// Participant pages
const JoinPage = lazy(() => import('./pages/participant/JoinPage'));
const QuizPage = lazy(() => import('./pages/participant/QuizPage'));
const CompletionPage = lazy(() => import('./pages/participant/CompletionPage'));

// Screen mode
const ScreenDisplayPage = lazy(() => import('./pages/screen/ScreenDisplayPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 120_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<Loading fullScreen />}>
          <Routes>
            {/* Root redirect */}
            <Route path="/" element={<Navigate to="/admin/login" replace />} />

            {/* Auth */}
            <Route path="/admin/login" element={<LoginPage />} />

            {/* Admin - Protected */}
            <Route
              path="/admin/dashboard"
              element={<AuthGuard><DashboardPage /></AuthGuard>}
            />
            <Route
              path="/admin/events"
              element={<AuthGuard><EventsPage /></AuthGuard>}
            />
            <Route
              path="/admin/events/new"
              element={<AuthGuard><EventFormPage /></AuthGuard>}
            />
            <Route
              path="/admin/events/:id"
              element={<AuthGuard><EventFormPage /></AuthGuard>}
            />
            <Route
              path="/admin/events/:id/questions"
              element={<AuthGuard><QuestionsPage /></AuthGuard>}
            />
            <Route
              path="/admin/events/:id/results"
              element={<AuthGuard><ResultsPage /></AuthGuard>}
            />
            <Route
              path="/admin/results"
              element={<AuthGuard><AdminResultsPage /></AuthGuard>}
            />
            <Route
              path="/admin/media"
              element={<AuthGuard><MediaPage /></AuthGuard>}
            />
            <Route
              path="/admin/settings"
              element={<AuthGuard><SettingsPage /></AuthGuard>}
            />

            {/* Participant flow - Public */}
            <Route path="/event/:slug" element={<JoinPage />} />
            <Route path="/event/:slug/quiz" element={<QuizPage />} />
            <Route path="/event/:slug/complete" element={<CompletionPage />} />

            {/* Screen mode - Public */}
            <Route path="/screen/:slug" element={<ScreenDisplayPage />} />

            {/* 404 */}
            <Route path="*" element={<Navigate to="/admin/login" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>

      {/* Toast notifications */}
      <Toaster
        position="top-right"
        gutter={8}
        toastOptions={{
          duration: 3000,
          style: {
            background: 'rgba(26, 16, 37, 0.95)',
            color: '#e9d5ff',
            border: '1px solid rgba(168, 85, 247, 0.25)',
            backdropFilter: 'blur(20px)',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: '500',
          },
          success: {
            iconTheme: { primary: '#a855f7', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;
