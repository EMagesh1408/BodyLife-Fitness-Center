import Icon from './Icon';
import gymLogo from '../../assets/gym-logo.svg';

/** Photo-backed brand panel for Login / Register. */
export default function AuthHero({ image, title, sub, perks, stats }) {
  return (
    <section className="auth-hero">
      <img className="auth-hero-bg" src={image} alt="" aria-hidden="true" />
      <div className="auth-hero-shade" aria-hidden="true" />
      <div className="brand" style={{ padding: 0 }}>
        <img className="brand-mark brand-logo" src={gymLogo} alt="Body Life Fitness Center gym logo" />
        <div><b>Body Life</b><small>Fitness Center</small></div>
      </div>
      <div>
        <h1>{title}</h1>
        <p style={{ color: '#c3cad9', maxWidth: 460, lineHeight: 1.65, margin: '16px 0 0' }}>{sub}</p>
        {perks && (
          <div className="auth-perks">
            {perks.map(([icon, text]) => (
              <div key={text} className="auth-perk"><span className="perk-ic"><Icon name={icon} size={15} /></span>{text}</div>
            ))}
          </div>
        )}
        {stats && (
          <div className="auth-stats">
            {stats.map(([v, l]) => <div key={l} className="auth-stat"><b>{v}</b><span>{l}</span></div>)}
          </div>
        )}
      </div>
      <div className="small" style={{ color: '#8d97ab' }}>
        © {new Date().getFullYear()} Body Life Fitness Center. Developed by <b style={{ color: '#c8f31d' }}>Magesh Kumar E</b> · Magesh Creation
      </div>
    </section>
  );
}
