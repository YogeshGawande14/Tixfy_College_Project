import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPage } from './pages/AdminPage';
import { AdminRegisterPage } from './pages/AdminRegisterPage';
import { BookingsPage } from './pages/BookingsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MovieDetailPage } from './pages/MovieDetailPage';
import { MoviesPage } from './pages/MoviesPage';
import { ReceiptPage } from './pages/ReceiptPage';
import { RegisterPage } from './pages/RegisterPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { TheatersPage } from './pages/TheatersPage';
import { TheatreAdminPage } from './pages/TheatreAdminPage';
import { TheatreRegistrationPage } from './pages/TheatreRegistrationPage';
import { WatchPartiesPage } from './pages/WatchPartiesPage';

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
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/admin-login" element={<AdminLoginPage />} />
              <Route path="/admin-register" element={<AdminRegisterPage />} />
              <Route
                path="/super-admin"
                element={
                  <ProtectedRoute mode="admin">
                    <SuperAdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/theatre-admin" element={<TheatreAdminPage />} />
              <Route path="/theatre-registration" element={<TheatreRegistrationPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CityProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
