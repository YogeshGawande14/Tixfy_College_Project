import { createBrowserRouter } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MovieDetailPage from './pages/MovieDetailPage.jsx';
import SeatSelectionPage from './pages/SeatSelectionPage.jsx';
import BookingConfirmPage from './pages/BookingConfirmPage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import DiscussionsPage from './pages/DiscussionsPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ManageUsers from './pages/admin/ManageUsers.jsx';
import ManageOwners from './pages/admin/ManageOwners.jsx';
import ManageSuperAdmins from './pages/admin/ManageSuperAdmins.jsx';
import ManageMovies from './pages/admin/ManageMovies.jsx';
import ManageTheatres from './pages/admin/ManageTheatres.jsx';
import OwnerLoginPage from './pages/owner/OwnerLoginPage.jsx';
import OwnerRegisterPage from './pages/owner/OwnerRegisterPage.jsx';
import OwnerDashboard from './pages/owner/OwnerDashboard.jsx';
import ManageScreens from './pages/owner/ManageScreens.jsx';
import ManageShows from './pages/owner/ManageShows.jsx';
import ViewBookings from './pages/owner/ViewBookings.jsx';

/** Central route map for Customer, Admin, and Theatre Owner pages. */
export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/movies/:id', element: <MovieDetailPage /> },
  { path: '/shows/:showId/seats', element: <SeatSelectionPage /> },
  { path: '/booking/confirm', element: <BookingConfirmPage /> },
  { path: '/my-bookings', element: <MyBookingsPage /> },
  { path: '/discussions', element: <DiscussionsPage /> },

  { path: '/admin/login', element: <AdminLoginPage /> },
  { path: '/admin/dashboard', element: <AdminDashboard /> },
  { path: '/admin/users', element: <ManageUsers /> },
  { path: '/admin/owners', element: <ManageOwners /> },
  { path: '/admin/super-admins', element: <ManageSuperAdmins /> },
  { path: '/admin/movies', element: <ManageMovies /> },
  { path: '/admin/theatres', element: <ManageTheatres /> },

  { path: '/owner/login', element: <OwnerLoginPage /> },
  { path: '/owner/register', element: <OwnerRegisterPage /> },
  { path: '/owner/dashboard', element: <OwnerDashboard /> },
  { path: '/owner/screens', element: <ManageScreens /> },
  { path: '/owner/shows', element: <ManageShows /> },
  { path: '/owner/bookings', element: <ViewBookings /> },
]);
