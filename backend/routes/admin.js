
import express from 'express';
import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import multer from 'multer';
import User from '../models/User.js';
import Estimate from '../models/Estimate.js';
import Activity from '../models/Activity.js';
import Dataset from '../models/Dataset.js';
import auth, { adminOnly } from '../middleware/auth.js';
import { logActivity } from '../utils/logActivity.js';
import {
  ML_DIR,
  DATASETS_DIR,
  ACTIVE_CSV,
  ensureDatasetDirs,
  validateCsvContent,
  ensureDefaultDataset,
  copyToActiveCsv,
} from '../utils/datasetManager.js';

// Create an Express router for admin-related API routes.
const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Define paths for ML metrics, preprocessing details and prediction data.
const METRICS_PATH = path.join(ML_DIR, 'models', 'metrics.json');
const PREPROC_PATH = path.join(ML_DIR, 'models', 'preprocessing.json');
const PREDICTIONS_PATH = path.join(ML_DIR, 'models', 'predictions.json');
const TMP_DIR = path.join(ML_DIR, 'tmp');

// Create the required dataset and temporary upload folders.
ensureDatasetDirs();
if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

// Configure Multer to upload CSV files with a maximum size of 10 MB.
const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isCsv =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (isCsv) cb(null, true);
    else cb(new Error('Only CSV files are allowed'));
  },
});

// Count documents in a MongoDB collection.
// Return 0 if the collection is unavailable or an error occurs.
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

// Read a JSON file and return a default value if the file is unavailable.
const loadJson = (filePath, fallback) => {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
};

// Load ML metrics, preprocessing information and prediction data.
const loadMetrics = () => loadJson(METRICS_PATH, []);
const loadPreprocessing = () => loadJson(PREPROC_PATH, null);
const loadPredictions = () => loadJson(PREDICTIONS_PATH, []);

// Find the Python executable from the virtual environment.
// Use the system Python if the virtual environment is unavailable.
const getPythonExecutable = () => {
  const winPython = path.join(ML_DIR, 'venv', 'Scripts', 'python.exe');
  const unixPython = path.join(ML_DIR, 'venv', 'bin', 'python');
  if (fs.existsSync(winPython)) return winPython;
  if (fs.existsSync(unixPython)) return unixPython;
  return 'python';
};

// Reload the Flask ML service after model training or model activation.
const reloadMlService = async () => {
  try {
    const mlUrl = process.env.ML_URL || 'http://localhost:8000';
    await fetch(`${mlUrl}/reload`, { method: 'POST' });
    return true;
  } catch {
    return false;
  }
};

// GET /api/admin/stats
// Fetch dashboard statistics, datasets, model metrics, users and activities.
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    await ensureDefaultDataset();

    // Fetch registered users and their basic details.
    const users = await User.find()
      .select('name email role createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();

    // Calculate the number of users, predictions and feedback records.
    const registeredUsers = users.length;
    const predictionsCount = await safeCount('Estimate');
    const feedbackCount = await safeCount('Feedback');

    // Fetch the active dataset and all available datasets.
    const activeDataset = await Dataset.findOne({ active: true }).lean();
    const datasets = await Dataset.find().sort({ uploadedAt: -1 }).lean();

    // Get the number of records in the active dataset.
    const datasetCount =
      activeDataset?.records ||
      loadPreprocessing()?.finalRows ||
      0;

    // Load machine learning information from JSON files.
    const modelMetrics = loadMetrics();
    const preprocessing = loadPreprocessing();
    const predictionsData = loadPredictions();

    // Find the active model or the model with the highest R² score.
    const activeObj =
      modelMetrics.find((m) => m.active) ||
      (modelMetrics.length
        ? modelMetrics.reduce((a, b) => (a.r2 >= b.r2 ? a : b))
        : null);

    // Get the R² score of the selected model.
    const bestModelR2 = activeObj
      ? activeObj.r2
      : modelMetrics.length
      ? Math.max(...modelMetrics.map((m) => m.r2))
      : 0;

    // Fetch the latest 12 activity records.
    const activities = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    // Format activity records for the dashboard.
    const recentActivity = activities.map((a) => ({
      id: a._id,
      type: a.type,
      text: a.message,
      actor: a.actor,
      sub: a.detail,
      time: a.createdAt,
    }));

    // Prepare the latest user information for the dashboard.
    const userActivity = users.slice(0, 10).map((u) => ({
      id: u._id,
      name: u.name || u.email.split('@')[0],
      email: u.email,
      role: u.role || 'user',
      lastActive: u.updatedAt || u.createdAt,
    }));

    // Send all dashboard information to the frontend.
    res.json({
      registeredUsers,
      predictionsThisMonth: predictionsCount,
      datasetRecords: datasetCount,
      bestModelR2,
      activeModel: activeObj?.name || 'Gradient',
      modelMetrics,
      preprocessing,
      predictionsData,
      activeDataset: activeDataset || null,
      datasets,
      recentActivity,
      activities,
      users: userActivity,
      recentFeedback: feedbackCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/activities
// Fetch the latest 50 application activity records.
router.get('/activities', auth, adminOnly, async (req, res) => {
  try {
    const activities = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(activities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/datasets
// Fetch all uploaded datasets and sort them by upload date.
router.get('/datasets', auth, adminOnly, async (req, res) => {
  try {
    await ensureDefaultDataset();
    const datasets = await Dataset.find().sort({ uploadedAt: -1 }).lean();
    res.json({ datasets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/datasets
// Upload a CSV dataset, validate it and set it as the active dataset.
router.post(
  '/datasets',
  auth,
  adminOnly,
  upload.single('dataset'),
  async (req, res) => {
    try {
      // Check whether a file was uploaded.
      if (!req.file) {
        return res.status(400).json({ message: 'CSV file is required' });
      }

      // Validate the uploaded CSV file.
      const validation = validateCsvContent(req.file.path);

      // Stop the upload if the dataset contains invalid data.
      if (!validation.valid) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          message: 'Dataset validation failed',
          errors: validation.errors,
        });
      }

      // Create a safe filename for storing the uploaded dataset.
      const originalName = req.file.originalname || 'dataset.csv';
      const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storedName = `${Date.now()}-${safeName}`;
      const destPath = path.join(DATASETS_DIR, storedName);

      // Save the uploaded dataset and update the active training CSV.
      fs.copyFileSync(req.file.path, destPath);
      fs.unlinkSync(req.file.path);

      // Copy to active housing.csv so Python training uses updated dataset.
      fs.copyFileSync(destPath, ACTIVE_CSV);

      // Mark previous datasets as inactive.
      await Dataset.updateMany({}, { $set: { active: false } });

      // Save the new dataset information in MongoDB.
      const dataset = await Dataset.create({
        name: originalName,
        storedName,
        records: validation.records,
        columns: validation.header,
        uploadedAt: new Date(),
        active: true,
      });

      // Record the dataset upload in the application activity log.
      await logActivity({
        type: 'dataset_uploaded',
        message: `Dataset uploaded: ${originalName}`,
        actor: 'Admin',
        detail: `${validation.records} records`,
      });

      res.status(201).json({
        message: 'Dataset uploaded and activated successfully.',
        dataset,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// POST /api/admin/datasets/:id/activate
// Activate a previously uploaded dataset.
router.post('/datasets/:id/activate', auth, adminOnly, async (req, res) => {
  try {
    // Check whether the supplied dataset ID is valid.
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid dataset ID' });
    }

    // Find the requested dataset.
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) return res.status(404).json({ message: 'Dataset not found' });

    // Copy the selected dataset to the active training file.
    await copyToActiveCsv(dataset.storedName);

    // Update the active status of all datasets.
    await Dataset.updateMany({}, { $set: { active: false } });
    dataset.active = true;
    await dataset.save();

    // Record the dataset activation in the activity log.
    await logActivity({
      type: 'dataset_activated',
      message: `Dataset activated: ${dataset.name}`,
      actor: 'Admin',
      detail: `${dataset.records} records`,
    });

    res.json({ message: `${dataset.name} is now active`, dataset });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/datasets/:id
// Delete a dataset and its stored file.
router.delete('/datasets/:id', auth, adminOnly, async (req, res) => {
  try {
    // Validate the dataset ID.
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid dataset ID' });
    }

    // Find the dataset to be deleted.
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) return res.status(404).json({ message: 'Dataset not found' });

    const wasActive = dataset.active;

    // Remove the stored file if it is not the default housing.csv.
    if (dataset.storedName !== 'housing.csv') {
      const filePath = path.join(DATASETS_DIR, dataset.storedName);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {}
      }
    }

    // Delete the dataset record from MongoDB.
    await dataset.deleteOne();

    // If the deleted dataset was active, activate the latest remaining dataset.
    if (wasActive) {
      const next = await Dataset.findOne().sort({ uploadedAt: -1 });
      if (next) {
        await copyToActiveCsv(next.storedName);
        next.active = true;
        await next.save();
      } else {
        await ensureDefaultDataset();
      }
    }

    // Record the dataset deletion in the activity log.
    await logActivity({
      type: 'dataset_deleted',
      message: `Dataset deleted: ${dataset.name}`,
      actor: 'Admin',
      detail: `${dataset.records} records`,
    });

    res.json({ message: 'Dataset deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/retrain
// Run the Python ML training script and reload the ML service.
router.post('/retrain', auth, adminOnly, async (req, res) => {
  try {
    // Find the Python executable and prepare the training command.
    const pythonExe = getPythonExecutable();
    const command = `"${pythonExe}" train_model.py`;

    // Execute the Python training script.
    exec(command, { cwd: ML_DIR, timeout: 120000 }, async (err, stdout, stderr) => {
      if (err) {
        return res.status(500).json({
          message: 'Model retraining failed',
          error: stderr || err.message,
        });
      }

      // Reload the ML service to use the newly trained model.
      const reloaded = await reloadMlService();

      // Read the updated model evaluation metrics.
      const metrics = loadMetrics();
      const best =
        metrics.find((m) => m.active) ||
        (metrics.length
          ? metrics.reduce((a, b) => (a.r2 >= b.r2 ? a : b))
          : null);

      // Record successful model training in the activity log.
      await logActivity({
        type: 'model_trained',
        message: 'ML model training completed',
        actor: best?.name || 'Gradient',
        detail: best ? `Best R² = ${best.r2}` : '',
      });

      res.json({
        message: 'Models retrained successfully',
        flaskReloaded: reloaded,
        output: stdout,
        modelMetrics: metrics,
        preprocessing: loadPreprocessing(),
        predictionsData: loadPredictions(),
      });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/users
// Fetch registered users without returning their password fields.
router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/users/:id
// Delete a user after validating the ID and preventing self-deletion.
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    // Check whether the user ID is valid.
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    // Prevent the admin from deleting their own account.
    if (String(req.userId) === String(req.params.id)) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    // Find and delete the selected user.
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/models/activate
// Activate a selected trained machine learning model.
router.post('/models/activate', auth, adminOnly, async (req, res) => {
  try {
    // Get the model name sent by the frontend.
    const { name } = req.body || {};
    if (!name) return res.status(400).json({ message: 'Model name is required' });

    // Load the available model evaluation metrics.
    const metrics = loadMetrics();
    if (!metrics.length) {
      return res.status(404).json({ message: 'No model metrics found. Train models first.' });
    }

    // Check whether the requested model exists.
    if (!metrics.some((m) => m.name === name)) {
      return res.status(404).json({ message: `Model "${name}" not found` });
    }

    // Update the active status of each model.
    const updated = metrics.map((m) => ({
      ...m,
      active: m.name === name,
    }));

    // Save the updated model information.
    fs.writeFileSync(METRICS_PATH, JSON.stringify(updated, null, 2));

    // Reload the ML service to use the selected model.
    const reloaded = await reloadMlService();

    // Record model activation in the activity log.
    await logActivity({
      type: 'model_activated',
      message: `ML model activated: ${name}`,
      actor: 'Admin',
      detail: 'Production model switched',
    });

    res.json({
      message: `${name} is now the active model`,
      flaskReloaded: reloaded,
      modelMetrics: updated,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Export the router so it can be used in the main server file.
export default router;
