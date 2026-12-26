let webPush = null;
try { webPush = require('web-push'); } catch { webPush = null; }
const User = require('../models/User');
const PushSubscription = require('../models/PushSubscription');

const publicKey = process.env.VAPID_PUBLIC_KEY || '';
const privateKey = process.env.VAPID_PRIVATE_KEY || '';
const configured = !!(webPush && publicKey && privateKey);
if (configured) {
  webPush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@body-life.local', publicKey, privateKey);
} else if (webPush) {
  console.warn('[push] VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY not set — push notifications disabled. Generate: npx web-push generate-vapid-keys');
}

async function sendPayload(subscription, payload) {
  try {
    await webPush.sendNotification(
      { endpoint: subscription.endpoint, keys: subscription.keys },
      JSON.stringify(payload),
    );
    return true;
  } catch (err) {
    // 404/410 = subscription is gone for good — delete it so we never retry dead endpoints.
    if (err.statusCode === 404 || err.statusCode === 410) {
      await PushSubscription.deleteOne({ _id: subscription._id }).catch(() => {});
    } else {
      console.error('[push] send failed:', err.message);
    }
    return false;
  }
}

/** Send to every subscription of one user. Never throws. */
async function sendToUser(userId, payload) {
  if (!configured) return 0;
  try {
    const subs = await PushSubscription.find({ user: userId }).lean();
    let sent = 0;
    for (const s of subs) if (await sendPayload(s, payload)) sent++;
    return sent;
  } catch (e) { console.error('[push]', e.message); return 0; }
}

/**
 * Favorite-member alert: notify users who favorited `actor` (never the actor themself),
 * respecting each recipient's notifyFavorites toggle. Fire-and-forget safe — never throws.
 */
async function notifyFavoritesOf(actor, type) {
  if (!configured || !actor?._id) return 0;
  try {
    const recipients = await User.find({
      _id: { $ne: actor._id },
      favorites: actor._id,
      notifyFavorites: { $ne: false },
    }).select('_id').lean();
    const payload = {
      title: 'Body Life Fitness Center',
      body: type === 'check-out' ? `${actor.name} just checked out` : `${actor.name} just checked in`,
      icon: '/icon-192.png',
      url: '/attendance',
      tag: `fav-${actor._id}-${type}`,
    };
    let sent = 0;
    for (const r of recipients) sent += await sendToUser(r._id, payload);
    return sent;
  } catch (e) { console.error('[push] notifyFavoritesOf:', e.message); return 0; }
}

module.exports = { configured, publicKey, sendToUser, notifyFavoritesOf };
