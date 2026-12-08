import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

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

export default function DoctorPanel() {
  const { role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  useEffect(() => {
    async function fetchDoctorRecords() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/doctor`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Unable to load doctor records.');
          return;
        }
        setDoctor(data.doctor);
        setAppointments(data.appointments || []);
      } catch {
        setError('Network error while loading doctor records.');
      } finally {
        setLoading(false);
      }
    }
    fetchDoctorRecords();
  }, [token, logout, navigate]);

  const handleToggleAvailability = async () => {
    if (!doctor) return;
    try {
      const res = await fetch(`${API_URL}/doctors/${doctor._id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setDoctor(data.doctor);
      }
    } catch {
      alert('Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (apptId, nextStatus) => {
    try {
      const res = await fetch(`${API_URL}/appointments/${apptId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Could not update status.');
        return;
      }
      setAppointments((prev) =>
        prev.map((a) => (a._id === apptId ? { ...a, status: data.appointment.status } : a))
      );
    } catch {
      alert('Network error while updating status.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          {doctor && (
            <p className="subtitle" style={{ marginBottom: 0 }}>
              {doctor.name} · {doctor.specialization} · Fee ₹{doctor.consultationFee}
            </p>
          )}
        </div>
        {doctor && (
          <button
            type="button"
            onClick={handleToggleAvailability}
            className={`btn ${doctor.isAvailable ? 'btn-primary' : 'btn-danger'}`}
          >
            {doctor.isAvailable ? 'Status: Available' : 'Status: Unavailable'}
          </button>
        )}
      </div>

      {loading && <p className="loading-text">Loading doctor records...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && appointments.length === 0 && (
        <p className="empty-text">No appointments scheduled for you yet.</p>
      )}

      <div className="cards-grid">
        {appointments.map((appt) => {
          const next = NEXT_STATUS[appt.status];
          const badgeColor = STATUS_COLORS[appt.status] || '#6b7280';
          return (
            <div className="appointment-card" key={appt._id}>
              <div className="card-header">
                <span className="appt-no">{appt.appointmentNo}</span>
                <div className="badge-group">
                  {appt.visitType === 'video' && <span className="video-tag">VIDEO</span>}
                  <span className="status-pill" style={{ backgroundColor: badgeColor }}>
                    {appt.status}
                  </span>
                </div>
              </div>
              <div className="card-body">
                <p>
                  <strong>Patient:</strong> {appt.patientId?.name || 'Patient'}
                </p>
                <p>
                  <strong>Phone:</strong> {appt.patientId?.phone || '—'}
                </p>
                <p>
                  <strong>Date:</strong> {formatDateDDMMYYYY(appt.date)} · {appt.timeSlot}
                </p>
                <p>
                  <strong>Type:</strong> {appt.visitType} · <strong>Fee:</strong> ₹{appt.fee}
                </p>
              </div>
              {next && (
                <div className="card-footer">
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    onClick={() => handleAdvanceStatus(appt._id, next)}
                  >
                    Move to {next}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
