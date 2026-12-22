import { fmtTime, fmtDate, fmtDuration, relativeDay } from '../../utils/date';
import Avatar from '../common/Avatar';

// Stacked date + time cell so every check-in/out always mentions its calendar date.
function DateTimeCell({ value, fallback }) {
  if (!value) return fallback || '—';
  return (
    <div className="dt-cell">
      <span className="dt-time">{fmtTime(value)}</span>
      <span className="dt-date">📅 {fmtDate(value)} {new Date(value).getFullYear()}</span>
    </div>
  );
}

export default function AttendanceRow({ row }) {
  const u = row.user || {};
  const mins = row.durationMinutes ?? (row.checkOut ? Math.round((new Date(row.checkOut) - new Date(row.checkIn)) / 60000) : null);
  const day = row.date || row.checkInDate;
  return (
    <tr>
      <td>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Avatar user={u} />
          <div><div style={{ fontWeight: 700 }}>{u.name || 'Member'}</div><div className="faint small">{u.email}</div></div>
        </div>
      </td>
      <td>
        <div className="dt-cell">
          <span className="dt-time" style={{ fontWeight: 700 }}>{relativeDay(day)}</span>
          <span className="dt-date">{day ? fmtDate(`${day}T00:00:00`) + ` ${new Date(`${day}T00:00:00`).getFullYear()}` : '—'}</span>
        </div>
      </td>
      <td><DateTimeCell value={row.checkIn} /></td>
      <td><DateTimeCell value={row.checkOut} fallback={<span className="chip green"><span className="dot" />In gym</span>} /></td>
      <td>{fmtDuration(mins)}</td>
    </tr>
  );
}
