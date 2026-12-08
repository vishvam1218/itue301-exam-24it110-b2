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
