import express from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import auth, { adminOnly } from '../middleware/auth.js';

// Create an Express router
const router = express.Router();

// Get the current file's directory path
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Define the path of the machine learning model metrics file
const METRICS_PATH = path.resolve(__dirname, '../../ml/models/metrics.json');

// Function to safely count documents in a MongoDB collection
const safeCount = async (modelName) => {
  try {
    // Check whether the requested model exists
    if (mongoose.models[modelName]) {
      // Return the total number of documents in the collection
      return await mongoose.models[modelName].countDocuments();
    }

    // Return zero if the model does not exist
    return 0;
  } catch {
    // Return zero if any database error occurs
    return 0;
  }
};

// Function to load machine learning model performance metrics
const loadMetrics = () => {
  try {
    // Check whether the metrics file exists
    if (!fs.existsSync(METRICS_PATH)) return [];

    // Read and convert the JSON file into JavaScript data
    return JSON.parse(fs.readFileSync(METRICS_PATH, 'utf-8'));
  } catch {
    // Return an empty array if the file cannot be loaded
    return [];
  }
};

// Admin route to get dashboard statistics
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    // Fetch all users with selected details, sorted by newest registration
    const users = await User.find()
      .select('name email role createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();

    // Get the total number of registered users
    const registeredUsers = users.length;

    // Get the total number of property predictions
    const predictionsCount = await safeCount('Estimate');

    // Store the total number of records in the housing dataset
    const datasetCount = 1500; // rows in housing.csv

    // Get the total number of user feedback records
    const feedbackCount = await safeCount('Feedback');

    // Load machine learning model performance details
    const modelMetrics = loadMetrics();

    // Find the highest R2 score among the available models
    const bestModelR2 = modelMetrics.length
      ? Math.max(...modelMetrics.map((m) => m.r2))
      : 0;

    // Get the details of the 10 most recently active users
    const activity = users.slice(0, 10).map((u) => ({
      id: u._id,
      name: u.name || u.email.split('@')[0],
      email: u.email,
      role: u.role || 'user',
      lastActive: u.updatedAt || u.createdAt,
    }));

    // Send dashboard statistics as a JSON response
    res.json({
      registeredUsers,
      predictionsThisMonth: predictionsCount,
      datasetRecords: datasetCount,
      bestModelR2,
      modelMetrics,
      users: activity,
      recentFeedback: feedbackCount,
    });
  } catch (err) {
    // Return an error response if fetching statistics fails
    res.status(500).json({ message: err.message });
  }
});

// Admin route to get all registered users
router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    // Fetch all users without exposing their passwords
    const users = await User.find().select('-password').sort({ createdAt: -1 });

    // Send the user details as a JSON response
    res.json(users);
  } catch (err) {
    // Return an error if users cannot be fetched
    res.status(500).json({ message: err.message });
  }
});

// Admin route to delete a user using their ID
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    // Find the user by ID and delete their record
    await User.findByIdAndDelete(req.params.id);

    // Send a success message after deletion
    res.json({ message: 'User deleted' });
  } catch (err) {
    // Return an error if the deletion fails
    res.status(500).json({ message: err.message });
  }
});

// Export the router to use it in the main server file
export default router;