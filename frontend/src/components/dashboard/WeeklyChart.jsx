import { dayShort, fmtDateLong } from '../../utils/date';
export default function WeeklyChart({ series = [] }) {
  const max = Math.max(1, ...series.map(s => s.checkIns));
  if (!series.length) return <div className="empty">No attendance data yet.</div>;
  return (
    <div className="bars">
      {series.map(s => (
        <div className="bar-col" key={s.date} title={`${fmtDateLong(`${s.date}T00:00:00`)} (${s.date}): ${s.checkIns} check-ins · ${s.minutes} min`}>
          <div className="bval">{s.checkIns || ''}</div>
          <div className={`bar ${s.checkIns ? '' : 'empty-bar'}`} style={{ height: `${Math.max(s.checkIns ? 12 : 4, (s.checkIns / max) * 120)}px` }} />
          <div className="blabel">{dayShort(s.date)}</div>
        </div>
      ))}
    </div>
  );
}
