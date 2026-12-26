const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true }, // admin logs in with this (from .env)
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: { type: String, enum: ['admin', 'member'], default: 'member' },
  phone: { type: String, default: '' },
  weightKg: { type: Number, default: null },
  heightCm: { type: Number, default: null },
  goal: { type: String, default: 'Build muscle & stay consistent', trim: true },
  avatar: { type: String, default: '' }, // profile photo (data URL, resized client-side) or '' for initials
  gender: { type: String, enum: ['', 'Male', 'Female', 'Other', 'Prefer not to say'], default: '' },
  dateOfBirth: { type: String, default: '' }, // YYYY-MM-DD
  isActive: { type: Boolean, default: true },
  lastSeenAt: { type: Date, default: null },
  // --- Favorites + push notifications ---
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  notifyFavorites: { type: Boolean, default: true }, // settings toggle: favorite check-in/out alerts
  // --- Weekly workout plan preference ---
  planMode: { type: String, enum: ['fixed', 'custom'], default: 'fixed' },
  weeklyExerciseCount: { type: Number, default: 4, min: 1, max: 12 }, // exercises per category per week (fixed rotation)
  customPlan: [{ // custom mode: explicit exercise ids per category for the week
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutCategory', default: null },
    categoryName: { type: String, default: '' },
    exerciseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exercise' }],
    exerciseNames: [{ type: String }], // fallback if library ids change
  }],
  activityLevel: { type: String, enum: ['sedentary', 'light', 'moderate', 'active', 'athlete'], default: 'moderate' },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function () {
  const o = this.toObject();
  delete o.password;
  return o;
};

module.exports = mongoose.model('User', userSchema);
