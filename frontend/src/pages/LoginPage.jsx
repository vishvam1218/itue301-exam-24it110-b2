import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister
        ? { name, email, password, phone }
        : { email, password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }

      if (isRegister) {
        setMessage('Registration successful! Please log in.');
        setIsRegister(false);
        setPassword('');
      } else {
        login(data.user, data.token);
        if (data.user.role === 'doctor') {
          navigate('/doctor');
        } else if (data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/my-appointments');
        }
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <div className="clinic-pill">
          <span className="live-dot" />
          Multi-Speciality Clinic · Instant Slot Booking
        </div>
        <h1>{isRegister ? 'Patient Registration' : 'MediSlot Portal'}</h1>
        <p className="subtitle">
          {isRegister
            ? 'Create a patient account to book appointments'
            : 'Sign in to manage your clinic appointments'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Enter your name"
                />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  pattern="\d{10}"
                  placeholder="9876543210"
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="Enter password"
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Register' : 'Login'}
          </button>
        </form>

        <div className="toggle-auth">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setMessage('');
            }}
          >
            {isRegister
              ? 'Already have an account? Login'
              : 'New patient? Register here'}
          </button>
        </div>

        {!isRegister && (
          <div className="demo-box">
            <span className="demo-title">Quick Demo Login</span>
            <div className="demo-chips">
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('patient1@test.com');
                  setPassword('Password123');
                }}
              >
                Patient
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('aarti@medislot.com');
                  setPassword('Doctor@123');
                }}
              >
                Dr. Aarti
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('rohan@medislot.com');
                  setPassword('Doctor@123');
                }}
              >
                Dr. Rohan
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('neha@medislot.com');
                  setPassword('Doctor@123');
                }}
              >
                Dr. Neha
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('vikram@medislot.com');
                  setPassword('Doctor@123');
                }}
              >
                Dr. Vikram
              </button>
              <button
                type="button"
                className="demo-chip"
                onClick={() => {
                  setEmail('admin@medislot.com');
                  setPassword('Admin@123');
                }}
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
