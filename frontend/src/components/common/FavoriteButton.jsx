import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { favoritesApi, errMsg } from '../../services/api';

/** Star toggle for a member — drives favorite check-in/out push alerts. */
export default function FavoriteButton({ memberId, memberName = 'member', onChange }) {
  const { user, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const favs = user?.favorites || [];
  const isFav = favs.map(String).includes(String(memberId));
  if (!memberId || String(memberId) === String(user?._id)) return null;

  const toggle = async (e) => {
    e.preventDefault(); e.stopPropagation(); setBusy(true);
    try {
      const optimistic = isFav ? favs.filter(f => String(f) !== String(memberId)) : [...favs, memberId];
      await (isFav ? favoritesApi.remove(memberId) : favoritesApi.add(memberId));
      await refreshUser().catch(() => {});
      onChange?.(optimistic);
    } catch (err) { alert(errMsg(err, 'Could not update favorites')); }
    finally { setBusy(false); }
  };
  return (
    <button type="button" className={`fav-star ${isFav ? 'on' : ''}`} disabled={busy}
      title={isFav ? `Remove ${memberName} from favorites` : `Favorite ${memberName} — get notified when they check in/out`}
      aria-label={isFav ? `Unfavorite ${memberName}` : `Favorite ${memberName}`}>{isFav ? '★' : '☆'}</button>
  );
}
