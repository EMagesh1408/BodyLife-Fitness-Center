/** Animated SVG progress ring — percent in the middle, optional caption below. */
export default function ProgressRing({ percent = 0, size = 124, label = 'complete', stroke = 9, color }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(100, Math.max(0, Number(percent) || 0));
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring-svg" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fill" strokeWidth={stroke}
          stroke={color || undefined} strokeDasharray={c} strokeDashoffset={c - (p / 100) * c} />
      </svg>
      <div className="ring-center">
        <span className="ring-pct">{Math.round(p)}%</span>
        {label && <span className="ring-label">{label}</span>}
      </div>
    </div>
  );
}
