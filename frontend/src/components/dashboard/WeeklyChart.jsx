import { dayShort, fmtDateLong, todayKey } from '../../utils/date';
import EmptyState from '../common/EmptyState';

export default function WeeklyChart({ series = [] }) {
  const max = Math.max(1, ...series.map(s => s.checkIns));
  const today = todayKey();
  if (!series.length) return <EmptyState icon="chart" title="No attendance data yet" hint="Check-ins will appear here as a daily trend." />;
  return (
    <div className="bars" role="img" aria-label={`Attendance chart: ${series.map(s => `${dayShort(s.date)} ${s.checkIns}`).join(', ')}`}>
      {series.map(s => (
        <div className={`bar-col ${s.date === today ? 'is-today' : ''}`} key={s.date}
          title={`${fmtDateLong(`${s.date}T00:00:00`)} (${s.date}): ${s.checkIns} check-ins · ${s.minutes} min`}>
          <div className="bval">{s.checkIns || ''}</div>
          <div className={`bar ${s.checkIns ? '' : 'empty-bar'}`} style={{ height: `${Math.max(s.checkIns ? 14 : 5, (s.checkIns / max) * 128)}px` }} />
          <div className="blabel">{s.date === today ? 'Today' : dayShort(s.date)}</div>
        </div>
      ))}
    </div>
  );
}
