import { pushApi, errMsg } from './api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** iPhone/iPad detection — iOS Safari only exposes web push inside an installed Home Screen app (iOS 16.4+). */
export const isIOS = () =>
  typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); // iPadOS reports as Mac

/** True when running as an installed PWA (Home Screen / Android install), not a browser tab. */
export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true);

/** Human-readable reason push cannot work here (iOS-specific guidance first), or '' when usable. */
export function pushBlockedReason() {
  if (isIOS() && !isStandalone())
    return 'On iPhone/iPad, alerts need the installed app: tap Share → "Add to Home Screen" (iOS 16.4+), open Body Life from the Home Screen, then turn alerts on in Profile.';
  if (isIOS() && !pushSupported())
    return 'This iOS version has no web push (needs iOS 16.4+). Update iOS, then open Body Life from the Home Screen app.';
  if (!pushSupported())
    return 'This browser doesn\'t support push (needs HTTPS, and on iPhone the installed Home Screen app on iOS 16.4+).';
  return '';
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

/** Ask permission, subscribe via the service worker, and save it on the server. */
export async function subscribeToPush() {
  if (!pushSupported()) throw new Error(pushBlockedReason() || 'Push notifications are not supported on this browser/device.');
  const { data } = await pushApi.publicKey();
  if (!data.configured || !data.publicKey) throw new Error('Push is not configured on the server yet (missing VAPID keys).');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notification permission was denied.');
  // In production main.jsx registers /sw.js; in dev there may be none — register so push works too.
  const reg = await navigator.serviceWorker.register('/sw.js').catch(() => navigator.serviceWorker.ready);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(data.publicKey) });
  await pushApi.subscribe(sub.toJSON(), navigator.userAgent);
  return sub;
}

export async function unsubscribeFromPush() {
  const sub = await currentSubscription();
  if (sub) { await pushApi.unsubscribe(sub.endpoint).catch((e) => { throw new Error(errMsg(e)); }); await sub.unsubscribe().catch(() => {}); }
}
