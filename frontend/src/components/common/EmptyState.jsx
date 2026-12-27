import Icon from './Icon';

/** Friendly empty state with optional action. */
export default function EmptyState({ icon = 'zap', title, hint, action }) {
  return (
    <div className="empty empty-state">
      <div className="empty-ic"><Icon name={icon} size={26} /></div>
      <div className="empty-title">{title}</div>
      {hint && <p className="hint" style={{ margin: '6px auto 0', maxWidth: 380 }}>{hint}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}
