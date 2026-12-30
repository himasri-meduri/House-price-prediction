import express from 'express';
import mongoose from 'mongoose';
import auth from '../middleware/auth.js';
import Feedback from '../models/Feedback.js';

// Create an Express router
const router = express.Router();

// ---------- POST /api/feedback ----------
// API route for users to submit a rating and optional comment for an estimate
router.post('/', auth, async (req, res) => {
  try {
    // Prevent admin accounts from submitting user feedback
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot send user feedback' });
    }

    // Get the estimate ID, rating, and comment from the request
    const { estimateId, estimate, rating, comment } = req.body || {};

    // Accept either estimateId or estimate as the estimate reference
    const estId = estimateId || estimate || null;

    // Check whether the provided estimate ID is valid
    if (estId && !mongoose.Types.ObjectId.isValid(estId)) {
      return res.status(400).json({ message: 'Invalid estimate ID' });
    }

    // Create a new feedback record in MongoDB
    const fb = await Feedback.create({
      // Store the ID of the logged-in user
      user: req.userId,

      // Store the related estimate ID, if provided
      estimate: estId || null,

      // Accept only the specified rating options
      // Use 'About right' if an invalid rating is provided
      rating: ['Too low', 'About right', 'Too high'].includes(rating)
        ? rating
        : 'About right',

      // Remove extra spaces from the comment before saving
      comment: String(comment || '').trim(),
    });

    // Return the newly created feedback with a success status
    res.status(201).json(fb);
  } catch (err) {
    // Return an error if feedback submission fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/feedback/history ----------
// API route to retrieve the logged-in user's previous feedback
router.get('/history', auth, async (req, res) => {
  try {
    // Prevent admin accounts from accessing user feedback history
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot access user feedback history' });
    }

    // Find all feedback submitted by the logged-in user
    // Display the latest feedback first
    const list = await Feedback.find({ user: req.userId }).sort({ createdAt: -1 });

    // Return the user's feedback history
    res.json(list);
  } catch (err) {
    // Return an error if feedback history cannot be retrieved
    res.status(500).json({ message: err.message });
  }
});

// Export the router for use in the main server file
export default router;