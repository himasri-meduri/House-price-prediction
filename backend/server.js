import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Import all API route files
import authRoutes from './routes/auth.js';
import estimateRoutes from './routes/estimate.js';
import compareRoutes from './routes/compare.js';
import historyRoutes from './routes/history.js';
import feedbackRoutes from './routes/feedback.js';
import adminRoutes from './routes/admin.js';

// Get the directory path of the current file
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Create the Express application
const app = express();

// ---------- MIDDLEWARE ----------

// Allow requests from the frontend running on these local ports
app.use(
 cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'https://house-price-prediction-frontend-9245.onrender.com'
    ],
    credentials: true,
  })
);

// Allow the server to read JSON data from incoming requests
app.use(express.json({ limit: '10mb' }));

// Allow the server to read form data from incoming requests
app.use(express.urlencoded({ extended: true }));

// Display HTTP request details in the terminal
app.use(morgan('dev'));

// ---------- STATIC UPLOADS ----------

// Set the folder path for storing uploaded files
const uploadsDir = path.join(process.cwd(), 'uploads');

// Create the uploads folder if it does not already exist
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Make uploaded files accessible through the /uploads URL
app.use('/uploads', express.static(uploadsDir));

// ---------- HEALTH CHECK ----------

// Check whether the backend server is running
app.get('/', (_, res) =>
  res.json({
    status: 'NivasValue API running',
    mlUrl: process.env.ML_URL || 'http://localhost:8000',
  })
);

// ---------- ROUTES ----------

// Handle user registration, login and authentication requests
app.use('/api/auth', authRoutes);

// Handle house price estimation requests
app.use('/api/estimate', estimateRoutes);

// Handle property comparison requests
app.use('/api/compare', compareRoutes);

// Handle user's previous estimate history
app.use('/api/history', historyRoutes);

// Handle user feedback requests
app.use('/api/feedback', feedbackRoutes);

// Handle administrator-related requests
app.use('/api/admin', adminRoutes);

// ---------- 404 HANDLER ----------

// Handle requests sent to routes that do not exist
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ---------- GLOBAL ERROR HANDLER ----------

// Handle errors that occur anywhere in the application
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

// ---------- START SERVER ----------

// Get the port number from the environment file or use 5000 by default
const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting the server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    // Confirm that the database connection was successful
    console.log('✅ MongoDB connected');

    // Start the Express server after connecting to MongoDB
    app.listen(PORT, () =>
      console.log(`🚀 Server running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    // Display the database connection error and stop the application
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });