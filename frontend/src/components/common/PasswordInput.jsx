import { useState } from 'react';
import Icon from './Icon';

/** Password field with show/hide toggle (+ optional strength meter via `strength`). */
export default function PasswordInput({ label, strength, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="field" style={{ marginBottom: props.style?.marginBottom }}>
      {label && <label className="flabel">{label}</label>}
      <div className="pw-wrap">
        <input className="input" type={show ? 'text' : 'password'} {...props} style={{ paddingRight: 44 }} />
        <button type="button" className="pw-toggle" tabIndex={-1}
          onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
        </button>
      </div>
      {strength && props.value && <StrengthMeter value={props.value} />}
    </div>
  );
}

export function StrengthMeter({ value = '' }) {
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
  const colors = ['var(--bad)', 'var(--bad)', 'var(--warn)', '#7ee2a8', 'var(--accent)', 'var(--accent)'];
  return (
    <div className="pw-strength" aria-live="polite">
      <div className="pw-bars">
        {[0, 1, 2, 3, 4].map(i => (
          <span key={i} style={{ background: i < score ? colors[score] : 'var(--card2)', borderColor: i < score ? colors[score] : 'var(--line)' }} />
        ))}
      </div>
      <span className="small" style={{ color: colors[score], fontWeight: 700 }}>{labels[score]}</span>
    </div>
  );
}
