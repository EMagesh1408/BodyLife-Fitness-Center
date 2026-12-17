const mongoose = require('mongoose');

const workoutCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
  icon: { type: String, default: '🏋️' },
  color: { type: String, default: '#6c5ce7' },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('WorkoutCategory', workoutCategorySchema);
