import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useTheme } from './hooks/useTheme';
import ProtectedRoute from './components/common/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import Workout from './pages/Workout';
import WorkoutHistory from './pages/WorkoutHistory';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';

const PAGE_TITLES = {
  '/login': 'Log in', '/register': 'Create account', '/dashboard': 'Dashboard',
  '/attendance': 'Attendance', '/workout': 'Workout', '/workout-history': 'Workout History',
  '/profile': 'Profile', '/admin': 'Admin Panel',
};

/** Scroll to top + set the browser tab title on every navigation. */
function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    const page = PAGE_TITLES[pathname];
    document.title = page ? `${page} · Body Life Fitness Center` : 'Body Life Fitness Center — Gym Management & Workout Tracking';
  }, [pathname]);
  return null;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner" />;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
}

export default function App() {
  const { theme, toggle } = useTheme();
  return (
    <AuthProvider>
      <RouteEffects />
      <Routes>
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route element={<MainLayout theme={theme} toggleTheme={toggle} />}>
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
          <Route path="/workout" element={<ProtectedRoute><Workout /></ProtectedRoute>} />
          <Route path="/workout-history" element={<ProtectedRoute><WorkoutHistory /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
