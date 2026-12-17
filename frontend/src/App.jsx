import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ToastProvider } from './context/ToastContext';

function PlaceholderPage({ title }) {
  return (
    <main style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
      <h1>{title}</h1>
      <p>React migration in progress.</p>
    </main>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CityProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<PlaceholderPage title="Tixify Home" />} />
              <Route path="/movies" element={<PlaceholderPage title="Movies" />} />
              <Route path="/movie-detail" element={<PlaceholderPage title="Movie Detail" />} />
              <Route path="/theaters" element={<PlaceholderPage title="Theaters" />} />
              <Route path="/bookings" element={<PlaceholderPage title="My Bookings" />} />
              <Route path="/receipt" element={<PlaceholderPage title="Booking Receipt" />} />
              <Route path="/watch-parties" element={<PlaceholderPage title="Watch Parties" />} />
              <Route path="/login" element={<PlaceholderPage title="Login" />} />
              <Route path="/register" element={<PlaceholderPage title="Register" />} />
              <Route path="/admin" element={<PlaceholderPage title="Admin" />} />
              <Route path="/admin-login" element={<PlaceholderPage title="Admin Login" />} />
              <Route path="/admin-register" element={<PlaceholderPage title="Admin Register" />} />
              <Route path="/super-admin" element={<PlaceholderPage title="Super Admin" />} />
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
