import { fmtTime, fmtDuration } from '../../utils/date';
import Avatar from '../common/Avatar';
export default function AttendanceRow({ row }) {
  const u = row.user || {};
  const mins = row.durationMinutes ?? (row.checkOut ? Math.round((new Date(row.checkOut) - new Date(row.checkIn)) / 60000) : null);
  return (
    <tr>
      <td>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Avatar user={u} />
          <div><div style={{ fontWeight: 700 }}>{u.name || 'Member'}</div><div className="faint small">{u.email}</div></div>
        </div>
      </td>
      <td>{fmtTime(row.checkIn)}</td>
      <td>{row.checkOut ? fmtTime(row.checkOut) : <span className="chip green"><span className="dot" />In gym</span>}</td>
      <td>{fmtDuration(mins)}</td>
    </tr>
  );
}
