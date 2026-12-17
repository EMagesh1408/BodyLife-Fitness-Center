const mongoose = require('mongoose');

const gymSettingsSchema = new mongoose.Schema({
  gymName: { type: String, default: 'Body Life Fitness Center' },
  tagline: { type: String, default: 'Train harder. Recover smarter.' },
  openingTime: { type: String, default: '05:00' },
  closingTime: { type: String, default: '23:00' },
  capacity: { type: Number, default: 10 },
  weeklyGoalDays: { type: Number, default: 5 },
}, { timestamps: true });

module.exports = mongoose.model('GymSettings', gymSettingsSchema);
