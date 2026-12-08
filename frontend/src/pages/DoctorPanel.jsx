import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDoctors() {
      setLoading(true);
      try {
        const res = await api.getDoctors();
        if (!ignore) {
          setDoctors(res.data?.doctors || []);
        }
      } catch (err) {
        if (!ignore) {
          setFeedback(err.message || 'Could not fetch doctor list.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleToggleAvailability(docId) {
    setFeedback('');
    setUpdatingId(docId);
    try {
      const res = await api.toggleDoctorAvailability(docId, token);
      const updatedDoc = res.data?.doctor;
      if (updatedDoc) {
        setDoctors((prev) =>
          prev.map((d) => (d._id === updatedDoc._id ? updatedDoc : d))
        );
        setFeedback(
          `${updatedDoc.name} is now ${
            updatedDoc.isAvailable ? 'Available' : 'Unavailable'
          } (cache invalidated).`
        );
      }
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setFeedback(err.message || 'Failed to update availability.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1 className="page-title">Doctor Panel</h1>
        <p className="page-subtitle">
          Lazy-loaded clinical workspace for managing consultation availability
          and patient visit progression.
        </p>
      </div>

      <div className="panel-grid">
        <div className="card">
          <h2 className="doctor-name">Appointment Status Updates</h2>
          <p className="page-subtitle">
            Patient visit status workflow placeholder: appointments advance
            strictly forward through{' '}
            <strong>
              booked &rarr; checked-in &rarr; in-consultation &rarr; completed
            </strong>{' '}
            via <code>PATCH /api/v1/appointments/:id/status</code>.
          </p>
        </div>

        <div className="card">
          <h2 className="doctor-name">Doctor Availability & Cache Control</h2>
          <p className="page-subtitle">
            Toggling availability calls <code>PATCH /api/v1/doctors/:id</code>{' '}
            and clears the cached <code>doctors:all</code> key.
          </p>

          {feedback && (
            <div className="alert alert-success" role="status">
              {feedback}
            </div>
          )}

          {loading ? (
            <p className="hint-note">Loading doctors...</p>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-row">
                  <div className="doctor-meta">
                    <h3>{doc.name}</h3>
                    <p>
                      {doc.specialization} · ₹{doc.consultationFee} ·{' '}
                      <strong>
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={updatingId === doc._id}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {updatingId === doc._id
                      ? 'Updating...'
                      : doc.isAvailable
                      ? 'Mark Unavailable'
                      : 'Mark Available'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
