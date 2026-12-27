import { Link } from 'react-router-dom';
import Icon from './Icon';

const ICON_NAMES = { '👥': 'users', '🟢': 'user', '⏱': 'clock', '📈': 'chart', '📅': 'calendar', '🏋️': 'dumbbell', '◎': 'target', '⚖️': 'scale', '🔥': 'flame' };

export default function StatCard({ label, value, foot, icon, tint, to }) {
  const inner = (
    <>
      <div className="stat-ic" style={tint ? { background: `${tint}22`, color: tint } : undefined}>
        {ICON_NAMES[icon]
          ? <Icon name={ICON_NAMES[icon]} size={20} />
          : <span aria-hidden="true">{icon}</span>}
      </div>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {foot && <div className="foot">{foot}</div>}
    </>
  );
  if (to) return <Link to={to} className="stat-card rise" style={{ ['--accent']: tint || undefined }}>{inner}</Link>;
  return <div className="stat-card rise">{inner}</div>;
}
