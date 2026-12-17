const GymSettings = require('../models/GymSettings');
const { asyncHandler } = require('../middleware/auth');

async function getSettings() {
  let s = await GymSettings.findOne();
  if (!s) s = await GymSettings.create({});
  return s;
}
exports.get = asyncHandler(async (req, res) => res.json(await getSettings()));
exports.update = asyncHandler(async (req, res) => {
  const s = await getSettings();
  ['gymName', 'tagline', 'openingTime', 'closingTime', 'capacity', 'weeklyGoalDays'].forEach(k => { if (req.body[k] !== undefined) s[k] = req.body[k]; });
  await s.save();
  res.json(s);
});
