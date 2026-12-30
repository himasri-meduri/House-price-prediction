import express from 'express';
import mongoose from 'mongoose';
import auth from '../middleware/auth.js';
import Feedback from '../models/Feedback.js';

const router = express.Router();

// POST /api/feedback — user submits rating + optional comment for an estimate
router.post('/', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot send user feedback' });
    }

    const { estimateId, estimate, rating, comment } = req.body || {};
    const estId = estimateId || estimate || null;

    if (estId && !mongoose.Types.ObjectId.isValid(estId)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    const fb = await Feedback.create({
      user: req.userId,
      estimate: estId || null,
      rating: ['Too low', 'About right', 'Too high'].includes(rating)
        ? rating
        : 'About right',
      comment: String(comment || '').trim(),
    });

    res.status(201).json(fb);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/feedback/history — optional: user's past feedback
router.get('/history', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot access user feedback history' });
    }

    const list = await Feedback.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;