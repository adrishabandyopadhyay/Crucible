const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
  },
  // Student memory — persists across sessions
  memory: {
    gaps: { type: [String], default: [] },          // concept weak spots
    avoidanceCount: { type: Number, default: 0 },   // how often they rage-quit
    preferredTeacher: { type: String, default: null }, // v or k
    hintStyle: { type: String, default: 'socratic' }, // how they learn best
    subjectStrengths: { type: [String], default: [] },
    lastActive: { type: Date, default: null },
  },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password
userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
