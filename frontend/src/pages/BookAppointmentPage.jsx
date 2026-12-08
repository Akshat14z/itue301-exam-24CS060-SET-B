import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const ALLOWED_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDoctors() {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const res = await api.getDoctors();
        if (ignore) return;
        const list = res.data?.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        } else if (list.length > 0) {
          setDoctorId(list[0]._id);
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(err.message || 'Unable to load doctors.');
        }
      } finally {
        if (!ignore) {
          setDoctorsLoading(false);
        }
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derived during render from selected doctor and visitType (no separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointmentNo('');

    if (!doctorId) {
      setSubmitError('Please select a doctor.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.bookAppointment(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedAppointmentNo(res.data?.appointment?.appointmentNo || '');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setSubmitError(err.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="narrow-container">
      <div className="page-header">
        <h1 className="page-title">Book an Appointment</h1>
        <p className="page-subtitle">
          Select a specialist, morning slot, and visit mode. Video visits carry
          a 20% discount.
        </p>
      </div>

      <div className="card">
        {doctorsLoading && <p>Loading available doctors...</p>}

        {doctorsError && (
          <div className="alert alert-error" role="alert">
            {doctorsError}
          </div>
        )}

        {bookedAppointmentNo && (
          <div className="alert alert-success" role="status">
            Appointment confirmed! Reference number:{' '}
            <strong>{bookedAppointmentNo}</strong>
          </div>
        )}

        {submitError && (
          <div className="alert alert-error" role="alert">
            {submitError}
          </div>
        )}

        {!doctorsLoading && !doctorsError && (
          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="doctorId">Doctor</label>
              <select
                id="doctorId"
                className="select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Choose a doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-two">
              <div className="field">
                <label htmlFor="date">Date</label>
                <input
                  id="date"
                  type="date"
                  className="input"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  className="select"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                className="select"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">In-Person (100% fee)</option>
                <option value="video">Video Consultation (80% fee)</option>
              </select>
            </div>

            <div className="fee-box">
              <span className="fee-label">
                Payable fee: {payableFee !== null ? `₹${payableFee}` : '₹—'}
              </span>
              {selectedDoctor && (
                <span className="fee-value">
                  {visitType === 'video' ? '20% video discount' : 'Standard'}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || doctors.length === 0}
            >
              {submitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
