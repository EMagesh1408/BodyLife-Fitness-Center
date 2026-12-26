const PushSubscription = require('../models/PushSubscription');
const { asyncHandler } = require('../middleware/auth');
const pushUtil = require('../utils/push');

// GET /api/push/vapid-public-key — frontend needs this to subscribe (empty if push not configured)
exports.publicKey = asyncHandler(async (req, res) => {
  res.json({ publicKey: pushUtil.publicKey, configured: pushUtil.configured });
});

// POST /api/push/subscribe { subscription, userAgent? } — upsert this device for the logged-in user
exports.subscribe = asyncHandler(async (req, res) => {
  const sub = req.body?.subscription || req.body;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth)
    return res.status(400).json({ message: 'Invalid subscription. Send { endpoint, keys: { p256dh, auth } }.' });
  if (!req.user.notifyFavorites) return res.status(403).json({ message: 'Notifications are turned off in your settings.' });
  await PushSubscription.findOneAndUpdate(
    { endpoint: sub.endpoint },
    { user: req.user._id, endpoint: sub.endpoint, keys: sub.keys, userAgent: req.body?.userAgent || '' },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.status(201).json({ subscribed: true });
});

// POST /api/push/unsubscribe { endpoint } — remove this device
exports.unsubscribe = asyncHandler(async (req, res) => {
  const endpoint = req.body?.endpoint;
  if (endpoint) await PushSubscription.deleteOne({ endpoint, user: req.user._id });
  res.json({ subscribed: false });
});

// PUT /api/push/preferences { notifyFavorites } — settings toggle (turning off also drops subscriptions)
exports.preferences = asyncHandler(async (req, res) => {
  if (typeof req.body?.notifyFavorites !== 'boolean')
    return res.status(400).json({ message: 'notifyFavorites (boolean) is required.' });
  req.user.notifyFavorites = req.body.notifyFavorites;
  await req.user.save();
  if (!req.user.notifyFavorites) await PushSubscription.deleteMany({ user: req.user._id });
  res.json({ user: req.user.toSafeJSON() });
});
