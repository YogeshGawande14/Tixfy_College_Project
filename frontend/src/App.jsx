import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout, ProtectedRoute } from './components';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ToastProvider } from './context/ToastContext';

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
              <Route path="/" element={<PlaceholderPage title="Tixify Home" bodyClass="page-home" />} />
              <Route
                path="/movies"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="Movies" bodyClass="page-movies" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/movie-detail"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="Movie Detail" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/theaters"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="Theaters" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="My Bookings" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receipt"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="Booking Receipt" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/watch-parties"
                element={
                  <ProtectedRoute>
                    <PlaceholderPage title="Watch Parties" />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<PlaceholderPage title="Login" />} />
              <Route path="/register" element={<PlaceholderPage title="Register" />} />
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
