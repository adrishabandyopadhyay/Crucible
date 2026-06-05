const express = require('express');
const Session = require('../models/Session');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/sessions — save session summary after it ends
router.post('/', protect, async (req, res) => {
  const { teacher, goal, subject, sessionMins, problems, gapsFound, avoidanceMoments, timeSpentSecs, summary } = req.body;
  try {
    const session = await Session.create({
      user: req.user._id,
      teacher, goal, subject, sessionMins,
      problems: problems || [],
      gapsFound: gapsFound || [],
      avoidanceMoments: avoidanceMoments || 0,
      timeSpentSecs: timeSpentSecs || 0,
      summary: summary || '',
    });
    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/sessions — get all sessions for this user (most recent first)
router.get('/', protect, async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/sessions/:id — get one session
router.get('/:id', protect, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.user._id });
    if (!session) return res.status(404).json({ message: 'Session not found' });
    res.json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
