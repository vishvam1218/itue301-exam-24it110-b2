import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/" className="brand-link">
          <span className="brand-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </span>
          MediSlot
        </Link>
      </div>
      <div className="navbar-links">
        {!token ? (
          <Link to="/" className="nav-link">
            Login
          </Link>
        ) : (
          <>
            {role === 'patient' && (
              <>
                <Link to="/book" className="nav-link">
                  Book Appointment
                </Link>
                <Link to="/my-appointments" className="nav-link">
                  My Appointments
                </Link>
              </>
            )}
            {role === 'doctor' && (
              <Link to="/doctor" className="nav-link">
                Doctor Panel
              </Link>
            )}
            {role === 'admin' && (
              <Link to="/admin" className="nav-link">
                Admin Panel
              </Link>
            )}
            <span className="nav-user">
              {user?.name} ({role})
            </span>
            <button type="button" onClick={handleLogout} className="btn btn-outline">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
