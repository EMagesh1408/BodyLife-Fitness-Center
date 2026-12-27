import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { settingsApi, attendanceApi } from '../services/api';
import Avatar from '../components/common/Avatar';
import Icon from '../components/common/Icon';
import { fmtTime, fmtDate } from '../utils/date';
import gymLogo from '../assets/gym-logo.svg';

const TITLES = {
  '/dashboard': ['Dashboard', "Today's pulse of the gym"],
  '/attendance': ['Attendance', 'Check in, check out, live floor'],
  '/workout': ['Workout', 'This week’s smart checklist'],
  '/workout-history': ['Workout History', 'Every week you have trained'],
  '/profile': ['Profile', 'Your details and goals'],
  '/admin': ['Admin Panel', 'Members, library & gym settings'],
};

export default function MainLayout({ theme, toggleTheme }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [insideCount, setInsideCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [now, setNow] = useState(new Date());
  const [gymName, setGymName] = useState('Body Life Fitness Center');
  const location = useLocation();
  const navigate = useNavigate();
  const [title, subtitle] = TITLES[location.pathname] || ['Dashboard', ''];
  const brandWords = (gymName || 'Body Life Fitness Center').split(/\s+/).filter(Boolean);
  const brandMain = brandWords.length >= 4 ? brandWords.slice(0, 2).join(' ') : (brandWords[0] || 'Body Life');
  const brandSub = brandWords.length >= 4 ? brandWords.slice(2).join(' ') : (brandWords[1] || 'Fitness Center');

  const handleLogout = () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setTimeout(() => { logout(); navigate('/login', { replace: true }); }, 1000);
  };

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    settingsApi.get().then(({ data }) => setGymName(data.gymName || 'Body Life Fitness Center')).catch(() => {});
    const tick = () => attendanceApi.current().then(({ data }) => setInsideCount(data.length)).catch(() => {});
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  const links = [
    { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: 'home' },
    { to: '/attendance', label: 'Attendance', short: 'Check-in', icon: 'clock' },
    { to: '/workout', label: 'Workout', short: 'Workout', icon: 'dumbbell' },
    { to: '/workout-history', label: 'History', short: 'History', icon: 'history' },
    { to: '/profile', label: 'Profile', short: 'Profile', icon: 'user' },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Panel', short: 'Admin', icon: 'gear' }] : []),
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main sidebar">
        <Link to="/dashboard" className="brand">
          <img className="brand-mark brand-logo" src={gymLogo} alt="Body Life Fitness Center gym logo" />
          <div><b>{brandMain}</b><small>{brandSub}</small></div>
        </Link>
        <div className="nav-label">Train</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {links.map(l => (
            <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="ic"><Icon name={l.icon} size={19} /></span>{l.label}
              {l.to === '/attendance' && insideCount > 0 && <span className="nav-badge">{insideCount} inside</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-promo" aria-hidden="true">
          <b>Train. Track.<br />Transform.</b>
          <small>{insideCount > 0 ? `${insideCount} member${insideCount === 1 ? '' : 's'} training right now — join the floor!` : 'Your next session is waiting. Small steps, every week.'}</small>
        </div>
        <div className="sidebar-foot">
          <div className="row-between">
            <Link to="/profile" className="sidebar-user" title="Open your profile">
              <Avatar user={user} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                <div className="faint small" style={{ textTransform: 'capitalize' }}>{user?.role}</div>
              </div>
            </Link>
            <button className="icon-btn" title="Log out" aria-label="Log out" onClick={handleLogout}><Icon name="logout" size={18} /></button>
          </div>
        </div>
      </aside>
      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(3px)', zIndex: 35 }} />}
      <div className="main-col">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={19} /></button>
          <div>
            <h2>{title}</h2><div className="sub">{subtitle}</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="topbar-clock" title="Current date & time"><span className="dot" />{fmtDate(now)} · <span className="tc-time">{fmtTime(now)}</span></span>
            <span className="chip green"><span className="dot" />{insideCount} inside</span>
            <button className="icon-btn mobile-logout" onClick={handleLogout} title="Log out" aria-label="Log out"><Icon name="logout" size={18} /></button>
            <button className="icon-btn" onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} aria-label="Toggle theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
          </div>
        </header>
        <main className="content" key={location.pathname}><Outlet /></main>
        <footer className="app-footer">
          © {new Date().getFullYear()} Body Life Fitness Center. All rights reserved.<br />
          Developed by <b>Magesh Kumar E</b> · Magesh Creation
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ic"><Icon name={l.icon} size={19} /></span>{l.short}
            {l.to === '/attendance' && insideCount > 0 && <span className="nav-badge">{insideCount}</span>}
          </NavLink>
        ))}
      </nav>

      {loggingOut && (
        <div className="session-overlay">
          <div className="session-card">
            <img className="session-mark brand-logo" src={gymLogo} alt="" />
            <h2 style={{ fontSize: 22 }}>Logging out…</h2>
            <p className="muted" style={{ marginTop: 8 }}>See you soon at Body Life Fitness Center</p>
            <div className="session-bar"><div /></div>
          </div>
        </div>
      )}
    </div>
  );
}
