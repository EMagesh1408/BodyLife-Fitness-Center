import { initials } from '../../utils/date';

/** Profile photo when uploaded, otherwise gradient initials. */
export default function Avatar({ user, className = 'avatar sm', style }) {
  if (user?.avatar) return <img className={`${className} avatar-img`} src={user.avatar} alt={user.name || 'Profile'} style={style} />;
  return <div className={className} style={style}>{initials(user?.name || '?')}</div>;
}
