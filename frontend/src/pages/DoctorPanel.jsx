import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role, user } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="page-container">
      <div className="form-card">
        <h1>Doctor Panel</h1>
        <p className="subtitle">Welcome, {user?.name || 'Doctor'}</p>
        <div className="placeholder-box">
          <h3>Consultation &amp; Status Updates</h3>
          <p>
            Manage patient check-ins, move appointments through{' '}
            <code>booked → checked-in → in-consultation → completed</code>, and
            toggle availability.
          </p>
        </div>
      </div>
    </div>
  );
}
