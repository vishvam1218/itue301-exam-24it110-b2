import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDateDDMMYYYY(dateValue) {
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AdminPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');
  const [formMsg, setFormMsg] = useState('');

  if (role !== 'admin') {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;
  }

  useEffect(() => {
    async function fetchOverview() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/admin/overview`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Unable to load admin overview.');
          return;
        }
        setStats(data.stats);
        setDoctors(data.doctors || []);
        setAppointments(data.appointments || []);
      } catch {
        setError('Network error while loading admin panel.');
      } finally {
        setLoading(false);
      }
    }
    fetchOverview();
  }, [token, logout, navigate]);

  const handleToggleDoctor = async (doctorId) => {
    try {
      const res = await fetch(`${API_URL}/admin/doctors/${doctorId}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setDoctors((prev) => prev.map((d) => (d._id === doctorId ? data.doctor : d)));
      }
    } catch {
      alert('Failed to update doctor availability.');
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setFormMsg('');
    try {
      const res = await fetch(`${API_URL}/admin/doctors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          specialization,
          consultationFee: Number(consultationFee),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg(data.message || 'Could not add doctor.');
        return;
      }
      setDoctors((prev) => [...prev, data.doctor]);
      setStats((prev) => (prev ? { ...prev, totalDoctors: prev.totalDoctors + 1 } : prev));
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setSpecialization('');
      setConsultationFee('500');
      setShowAddForm(false);
    } catch {
      setFormMsg('Network error while adding doctor.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Admin Panel</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            Clinic overview, doctor management, and all appointments
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? 'Close Form' : '+ Add Doctor'}
        </button>
      </div>

      {loading && <p className="loading-text">Loading clinic overview...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Patients</span>
            <strong className="stat-value">{stats.totalPatients}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Doctors</span>
            <strong className="stat-value">{stats.totalDoctors}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Appointments</span>
            <strong className="stat-value">{stats.totalAppointments}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Total Revenue</span>
            <strong className="stat-value">₹{stats.totalRevenue}</strong>
          </div>
        </div>
      )}

      {showAddForm && (
        <div className="form-card" style={{ maxWidth: '100%', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>Register New Doctor</h2>
          {formMsg && <div className="alert alert-error">{formMsg}</div>}
          <form onSubmit={handleAddDoctor} className="admin-form-grid">
            <div className="form-group">
              <label htmlFor="docName">Doctor Name</label>
              <input id="docName" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Dr. Meera Joshi" />
            </div>
            <div className="form-group">
              <label htmlFor="docSpec">Specialization</label>
              <input id="docSpec" value={specialization} onChange={(e) => setSpecialization(e.target.value)} required placeholder="Pediatrics" />
            </div>
            <div className="form-group">
              <label htmlFor="docEmail">Email</label>
              <input id="docEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="meera@medislot.com" />
            </div>
            <div className="form-group">
              <label htmlFor="docPhone">Phone (10 digits)</label>
              <input id="docPhone" value={phone} onChange={(e) => setPhone(e.target.value)} required pattern="\d{10}" placeholder="9876543219" />
            </div>
            <div className="form-group">
              <label htmlFor="docFee">Fee (₹100 - ₹5000)</label>
              <input id="docFee" type="number" min={100} max={5000} value={consultationFee} onChange={(e) => setConsultationFee(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="docPass">Password</label>
              <input id="docPass" type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Min 6 chars" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <button type="submit" className="btn btn-primary">Create Doctor Account</button>
            </div>
          </form>
        </div>
      )}

      {!loading && !error && (
        <>
          <h2 className="section-title">Doctors ({doctors.length})</h2>
          <div className="cards-grid" style={{ marginBottom: '2rem' }}>
            {doctors.map((doc) => (
              <div className="appointment-card" key={doc._id}>
                <div className="card-header">
                  <span className="appt-no">{doc.specialization}</span>
                  <span
                    className="status-pill"
                    style={{ backgroundColor: doc.isAvailable ? '#0d9488' : '#6b7280' }}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <div className="card-body">
                  <p><strong>Name:</strong> {doc.name}</p>
                  <p><strong>Consultation Fee:</strong> ₹{doc.consultationFee}</p>
                </div>
                <div className="card-footer">
                  <button
                    type="button"
                    className="btn btn-outline btn-full"
                    onClick={() => handleToggleDoctor(doc._id)}
                  >
                    Toggle Availability
                  </button>
                </div>
              </div>
            ))}
          </div>

          <h2 className="section-title">All Appointments ({appointments.length})</h2>
          <div className="cards-grid">
            {appointments.map((appt) => (
              <div className="appointment-card" key={appt._id}>
                <div className="card-header">
                  <span className="appt-no">{appt.appointmentNo}</span>
                  <div className="badge-group">
                    {appt.visitType === 'video' && <span className="video-tag">VIDEO</span>}
                    <span
                      className="status-pill"
                      style={{ backgroundColor: STATUS_COLORS[appt.status] || '#6b7280' }}
                    >
                      {appt.status}
                    </span>
                  </div>
                </div>
                <div className="card-body">
                  <p><strong>Patient:</strong> {appt.patientId?.name || 'Patient'}</p>
                  <p><strong>Doctor:</strong> {appt.doctorId?.name || 'Doctor'}</p>
                  <p><strong>Date:</strong> {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}</p>
                  <p><strong>Fee:</strong> ₹{appt.fee}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
