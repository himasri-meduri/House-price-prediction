import express from 'express';
import mongoose from 'mongoose';
import Estimate from '../models/Estimate.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Helper: block admin from accessing user-only history routes
const blockAdmin = (req, res, next) => {
  if (req.role === 'admin') {
    return res.status(403).json({ message: 'Admins do not have user history' });
  }
  next();
};

// GET /api/history — all estimates for the logged-in user
router.get('/', auth, blockAdmin, async (req, res) => {
  try {
    const list = await Estimate.find({ user: req.userId }).sort({
      createdAt: -1,
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/history/:id — single estimate
router.get('/:id', auth, blockAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    const doc = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!doc) return res.status(404).json({ message: 'Estimate not found' });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/history/:id/save — toggle saved star
router.patch('/:id/save', auth, blockAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    const doc = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!doc) return res.status(404).json({ message: 'Estimate not found' });

    doc.saved = !doc.saved;
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/history/:id — delete one estimate
router.delete('/:id', auth, blockAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    const deleted = await Estimate.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Estimate not found' });
    }

    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/history — clear all history for the logged-in user
router.delete('/', auth, blockAdmin, async (req, res) => {
  try {
    await Estimate.deleteMany({ user: req.userId });
    res.json({ message: 'All history cleared' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;