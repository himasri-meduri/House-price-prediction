import express from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import auth, { adminOnly } from '../middleware/auth.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const METRICS_PATH = path.resolve(__dirname, '../../ml/models/metrics.json');

const safeCount = async (modelName) => {
  try {
    if (mongoose.models[modelName]) {
      return await mongoose.models[modelName].countDocuments();
    }
    return 0;
  } catch {
    return 0;
  }
};

const loadMetrics = () => {
  try {
    if (!fs.existsSync(METRICS_PATH)) return [];
    return JSON.parse(fs.readFileSync(METRICS_PATH, 'utf-8'));
  } catch {
    return [];
  }
};

router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find()
      .select('name email role createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();

    const registeredUsers = users.length;
    const predictionsCount = await safeCount('Estimate');
    const datasetCount = 1500; // rows in housing.csv
    const feedbackCount = await safeCount('Feedback');

    const modelMetrics = loadMetrics();
    const bestModelR2 = modelMetrics.length
      ? Math.max(...modelMetrics.map((m) => m.r2))
      : 0;

    const activity = users.slice(0, 10).map((u) => ({
      id: u._id,
      name: u.name || u.email.split('@')[0],
      email: u.email,
      role: u.role || 'user',
      lastActive: u.updatedAt || u.createdAt,
    }));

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
    res.status(500).json({ message: err.message });
  }
});

router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;