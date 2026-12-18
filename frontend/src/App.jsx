import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout, ProtectedRoute } from './components';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ToastProvider } from './context/ToastContext';
import { BookingsPage } from './pages/BookingsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MovieDetailPage } from './pages/MovieDetailPage';
import { MoviesPage } from './pages/MoviesPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { RegisterPage } from './pages/RegisterPage';
import { TheatersPage } from './pages/TheatersPage';
import { WatchPartiesPage } from './pages/WatchPartiesPage';

function PlaceholderPage({ title, bodyClass = '' }) {
  return (
    <Layout bodyClass={bodyClass}>
      <main style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
        <h1>{title}</h1>
        <p>React migration in progress.</p>
      </main>
    </Layout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CityProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/movies"
                element={
                  <ProtectedRoute>
                    <MoviesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/movie-detail"
                element={
                  <ProtectedRoute>
                    <MovieDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/theaters"
                element={
                  <ProtectedRoute>
                    <TheatersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <BookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receipt"
                element={
                  <ProtectedRoute>
                    <ReceiptPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/watch-parties"
                element={
                  <ProtectedRoute>
                    <WatchPartiesPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute mode="admin">
                    <PlaceholderPage title="Admin" />
                  </ProtectedRoute>
                }
              />
              <Route path="/admin-login" element={<PlaceholderPage title="Admin Login" />} />
              <Route path="/admin-register" element={<PlaceholderPage title="Admin Register" />} />
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute mode="admin">
                    <PlaceholderPage title="Super Admin" />
                  </ProtectedRoute>
                }
              />
              <Route path="/theatre-admin" element={<PlaceholderPage title="Theatre Admin" />} />
              <Route
                path="/theatre-registration"
                element={<PlaceholderPage title="Theatre Registration" />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CityProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
