import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const fallback = role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/my-appointments';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
