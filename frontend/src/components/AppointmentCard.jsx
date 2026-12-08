const STATUS_COLOR_MAP = {
  booked: {
    backgroundColor: '#fdf4ef',
    color: '#c56a3d',
    borderColor: '#ecc6b4',
  },
  'checked-in': {
    backgroundColor: '#efefef',
    color: '#222222',
    borderColor: '#cccccc',
  },
  'in-consultation': {
    backgroundColor: '#faf3e6',
    color: '#8f6024',
    borderColor: '#e6d0ad',
  },
  completed: {
    backgroundColor: '#eff5f0',
    color: '#2e5739',
    borderColor: '#c3dac7',
  },
  cancelled: {
    backgroundColor: '#f3f3f3',
    color: '#6b6b6b',
    borderColor: '#dddddd',
  },
};

/**
 * Formats an ISO or Date value as DD/MM/YYYY using UTC date parts.
 */
function formatDateDDMMYYYY(dateValue) {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;

  return (
    <article className="appointment-card">
      <div className="card-top">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>

        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <div className="card-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>

        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>

        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>

        <div>
          <span className="detail-label">Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      <div className="card-footer">
        <span className="results-count">
          {status === 'booked' ? 'Eligible for cancellation' : 'Status locked'}
        </span>

        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
