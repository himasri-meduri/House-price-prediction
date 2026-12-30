import express from 'express';
import mongoose from 'mongoose';
import Estimate from '../models/Estimate.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Middleware to prevent admin users from accessing user history routes
const blockAdmin = (req, res, next) => {
  if (req.role === 'admin') {
    return res.status(403).json({ message: 'Admins do not have user history' });
  }
  next();
};

// GET /api/history — Get all estimates of the logged-in user
router.get('/', auth, blockAdmin, async (req, res) => {
  try {
    // Find the user's estimates and display the newest ones first
    const list = await Estimate.find({ user: req.userId }).sort({
      createdAt: -1,
    });

    // Send the estimate history as a response
    res.json(list);
  } catch (err) {
    // Return an error if the history cannot be retrieved
    res.status(500).json({ message: err.message });
  }
});

// GET /api/history/:id — Get details of one estimate
router.get('/:id', auth, blockAdmin, async (req, res) => {
  try {
    // Check whether the given estimate ID is valid
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    // Find the estimate that belongs to the logged-in user
    const doc = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!doc) return res.status(404).json({ message: 'Estimate not found' });

    // Send the estimate details
    res.json(doc);
  } catch (err) {
    // Return an error if the estimate cannot be retrieved
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/history/:id/save — Toggle the saved status of an estimate
router.patch('/:id/save', auth, blockAdmin, async (req, res) => {
  try {
    // Check whether the estimate ID is valid
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    // Find the estimate belonging to the logged-in user
    const doc = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!doc) return res.status(404).json({ message: 'Estimate not found' });

    // Change the saved status (true to false or false to true)
    doc.saved = !doc.saved;
    await doc.save();

    // Send the updated estimate
    res.json(doc);
  } catch (err) {
    // Return an error if the saved status cannot be updated
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/history/:id — Delete one estimate from history
router.delete('/:id', auth, blockAdmin, async (req, res) => {
  try {
    // Check whether the estimate ID is valid
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    // Delete the estimate only if it belongs to the logged-in user
    const deleted = await Estimate.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!deleted) {
      return res.status(404).json({ message: 'Estimate not found' });
    }

    // Confirm that the estimate was deleted
    res.json({ message: 'Deleted' });
  } catch (err) {
    // Return an error if the estimate cannot be deleted
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/history — Clear all estimates of the logged-in user
router.delete('/', auth, blockAdmin, async (req, res) => {
  try {
    // Delete all estimates belonging to the logged-in user
    await Estimate.deleteMany({ user: req.userId });

    // Confirm that the complete history was cleared
    res.json({ message: 'All history cleared' });
  } catch (err) {
    // Return an error if the history cannot be cleared
    res.status(500).json({ message: err.message });
  }
});

export default router;