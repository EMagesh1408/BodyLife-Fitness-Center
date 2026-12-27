export default function StatCard({ label, value, foot, icon, tint }) {
  return (
    <div className="stat-card rise">
      <div className="stat-ic" style={tint ? { background: `${tint}22` } : undefined}>{icon}</div>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {foot && <div className="foot">{foot}</div>}
    </div>
  );
}
