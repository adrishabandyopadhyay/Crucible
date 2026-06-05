const express = require('express');
const fetch = require('node-fetch');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/chat — proxy to Anthropic, protected by JWT
router.post('/', protect, async (req, res) => {
  const { model, system, messages, max_tokens } = req.body;
  if (!messages?.length) return res.status(400).json({ message: 'messages required' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model || 'claude-sonnet-4-20250514',
        max_tokens: max_tokens || 1000,
        system,
        messages,
      }),
    });

    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: 'Anthropic API error: ' + err.message });
  }
});

module.exports = router;
