import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getMyAppointments(token);
        if (!ignore) {
          setAppointments(res.data?.appointments || []);
        }
      } catch (err) {
        if (ignore) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (err.status === 403) {
          setError('This page is for patients only. Please use the Doctor Panel.');
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleCancel(appointmentNo) {
    setActionMessage('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await api.cancelAppointment(target._id, token);
      const updated = res.data?.appointment;
      if (updated) {
        setAppointments((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
        setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionMessage(err.message || 'Unable to cancel appointment.');
    }
  }

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">My Appointments</h1>
        <p className="page-subtitle">
          View your scheduled clinic visits, filter by status or visit type, and
          cancel upcoming bookings.
        </p>
      </div>

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {loading && (
        <div className="state-box" role="status">
          Loading your appointments...
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="filters-bar">
            <div className="filters-controls">
              <div className="field filter-item">
                <label htmlFor="statusFilter">Status</label>
                <select
                  id="statusFilter"
                  className="select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field filter-item">
                <label htmlFor="visitTypeFilter">Visit Type</label>
                <select
                  id="visitTypeFilter"
                  className="select"
                  value={visitTypeFilter}
                  onChange={(e) => setVisitTypeFilter(e.target.value)}
                >
                  {VISIT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <span className="results-count">
              Showing {filteredAppointments.length} of {appointments.length}{' '}
              appointments
            </span>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="state-box">
              <p>No appointments match your current filter.</p>
              <Link to="/book" className="btn btn-primary btn-sm">
                Book an Appointment
              </Link>
            </div>
          ) : (
            <div className="appointments-grid">
              {filteredAppointments.map((appt) => (
                <AppointmentCard
                  key={appt._id}
                  appointmentNo={appt.appointmentNo}
                  doctorName={appt.doctorId?.name || 'Assigned Doctor'}
                  date={appt.date}
                  timeSlot={appt.timeSlot}
                  visitType={appt.visitType}
                  status={appt.status}
                  fee={appt.fee}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
