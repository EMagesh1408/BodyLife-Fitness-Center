import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { settingsApi, attendanceApi } from '../services/api';
import Avatar from '../components/common/Avatar';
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
  const handleLogout = () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setTimeout(() => { logout(); navigate('/login', { replace: true }); }, 1000);
  };
  const [gymName, setGymName] = useState('Body Life Fitness Center');
  const location = useLocation();
  const navigate = useNavigate();
  const [title, subtitle] = TITLES[location.pathname] || ['Dashboard', ''];
  const brandWords = (gymName || 'Body Life Fitness Center').split(/\s+/).filter(Boolean);
  const brandMain = brandWords.length >= 4 ? brandWords.slice(0, 2).join(' ') : (brandWords[0] || 'Body Life');
  const brandSub = brandWords.length >= 4 ? brandWords.slice(2).join(' ') : (brandWords[1] || 'Fitness Center');

  useEffect(() => {
    settingsApi.get().then(({ data }) => setGymName(data.gymName || 'Body Life Fitness Center')).catch(() => {});
    const tick = () => attendanceApi.current().then(({ data }) => setInsideCount(data.length)).catch(() => {});
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  const links = [
    { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: '◧' },
    { to: '/attendance', label: 'Attendance', short: 'Check-in', icon: '◷' },
    { to: '/workout', label: 'Workout', short: 'Workout', icon: '🏋️' },
    { to: '/workout-history', label: 'History', short: 'History', icon: '↺' },
    { to: '/profile', label: 'Profile', short: 'Profile', icon: '◎' },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Panel', short: 'Admin', icon: '⚙️' }] : []),
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <img className="brand-mark brand-logo" src={gymLogo} alt="Body Life Fitness Center gym logo" />
          <div><b>{brandMain}</b><small>{brandSub}</small></div>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {links.map(l => (
            <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span className="ic">{l.icon}</span>{l.label}
              {l.to === '/attendance' && insideCount > 0 && <span className="nav-badge">{insideCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="row-between">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 0 }}>
              <Avatar user={user} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                <div className="faint small" style={{ textTransform: 'capitalize' }}>{user?.role}</div>
              </div>
            </div>
            <button className="icon-btn" title="Log out" onClick={handleLogout}>⎋</button>
          </div>
        </div>
      </aside>
      {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 35 }} />}
      <div className="main-col">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)}>☰</button>
          <div>
            <h2>{title}</h2><div className="sub">{subtitle}</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="chip green"><span className="dot" />{insideCount} inside</span>
            <button className="icon-btn mobile-logout" onClick={handleLogout} title="Log out" aria-label="Log out">⎋</button>
            <button className="icon-btn" onClick={toggleTheme} title="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
          </div>
        </header>
        <main className="content"><Outlet /></main>
        <footer className="app-footer">
          © {new Date().getFullYear()} Body Life Fitness Center. All rights reserved.<br />
          Developed by <b>Magesh Kumar E</b> · Magesh Creation
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map(l => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="ic">{l.icon}</span>{l.short}
          </NavLink>
        ))}
      </nav>

      {loggingOut && (
        <div className="session-overlay">
          <div className="session-card">
            <img className="session-mark brand-logo" src={gymLogo} alt="" />
            <h2 style={{ fontSize: 22 }}>Logging out…</h2>
            <p className="muted" style={{ marginTop: 8 }}>See you soon at Body Life Fitness Center 👋</p>
            <div className="session-bar"><div /></div>
          </div>
        </div>
      )}
    </div>
  );
}
