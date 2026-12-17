export default function Modal({ open, onClose, title, subtitle, children }) {
  if (!open) return null;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal rise" onClick={(e) => e.stopPropagation()}>
        <div className="row-between" style={{ marginBottom: 4 }}>
          <div><h3 style={{ fontSize: 19 }}>{title}</h3>{subtitle && <p className="hint" style={{ margin: '4px 0 0' }}>{subtitle}</p>}</div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div style={{ marginTop: 18 }}>{children}</div>
      </div>
    </div>
  );
}
