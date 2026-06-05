const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/memory — fetch student memory profile
router.get('/', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('memory name');
    res.json(user.memory);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/memory — update after session ends
router.put('/', protect, async (req, res) => {
  const { gaps, avoidanceCount, preferredTeacher, subjectStrengths } = req.body;
  try {
    const user = await User.findById(req.user._id);

    // Merge gaps — keep unique, cap at 20
    if (gaps?.length) {
      const merged = [...new Set([...user.memory.gaps, ...gaps])].slice(0, 20);
      user.memory.gaps = merged;
    }
    if (typeof avoidanceCount === 'number')
      user.memory.avoidanceCount += avoidanceCount;
    if (preferredTeacher)
      user.memory.preferredTeacher = preferredTeacher;
    if (subjectStrengths?.length)
      user.memory.subjectStrengths = [...new Set([...user.memory.subjectStrengths, ...subjectStrengths])];

    user.memory.lastActive = new Date();
    await user.save();
    res.json(user.memory);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/memory — reset memory (student wants fresh start)
router.delete('/', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      memory: { gaps: [], avoidanceCount: 0, preferredTeacher: null, subjectStrengths: [], lastActive: null }
    });
    res.json({ message: 'Memory cleared' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
