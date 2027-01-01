import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import auth from '../middleware/auth.js';
import Estimate from '../models/Estimate.js';
import User from '../models/User.js';
import { logActivity } from '../utils/logActivity.js';

// Create an Express router
const router = express.Router();

// Get the machine learning API URL from environment variables
const ML_URL = process.env.ML_URL || 'http://localhost:8000';

// Get the current file's directory path
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Define the path of the machine learning model metrics file
const METRICS_PATH = path.resolve(__dirname, '../../ml/models/metrics.json');

// ---------- SANITIZE INPUT FOR FLASK ----------

// Function to clean and prepare property details before sending them to Flask
const buildMlPayload = (body) => {
  // Get the amenities provided by the user
  const rawAmenities = body.amenities;

  // Convert amenities into an array if they are provided as a string
  const amenities = Array.isArray(rawAmenities)
    ? rawAmenities
    : typeof rawAmenities === 'string' && rawAmenities.trim()
    ? rawAmenities.split(',').map((a) => a.trim()).filter(Boolean)
    : [];

  // Return property details in the required format
  return {
    city: String(body.city || '').trim(),
    locality: String(body.locality || '').trim(),
    pinCode: String(body.pinCode || '').trim(),
    area: Number(body.area) || 0,
    bedrooms: Number(body.bedrooms) || 0,
    bathrooms: Number(body.bathrooms) || 0,
    floors: Number(body.floors) || 1,
    propertyType: String(body.propertyType || 'Apartment').trim(),
    age: Number(body.age) || 0,
    furnishing: String(body.furnishing || 'Unfurnished').trim(),
    parking: String(body.parking || 'None').trim(),
    amenities,
    model: String(body.model || 'Gradient').trim(),
  };
};

// ---------- FALLBACK FORMULA (if Flask is down) ----------

// Function to calculate the property price if the ML service is unavailable
const fallbackPrice = (body) => {
  // Extract property details and assign default values
  const {
    area = 0,
    bedrooms = 0,
    bathrooms = 0,
    floors = 1,
    age = 0,
    furnishing = 'Unfurnished',
    parking = 'None',
    amenities = [],
    locality = '',
    model = 'Gradient',
  } = body;

  // Calculate the base price using the property area
  let price = Number(area) * 5200;

  // Add the price based on the number of bedrooms
  price += Number(bedrooms) * 180000;

  // Add the price based on the number of bathrooms
  price += Number(bathrooms) * 90000;

  // Add extra cost for additional floors
  price += Math.max(0, Number(floors) - 1) * 120000;

  // Reduce the price based on the property's age
  price *= 1 - Math.min(0.3, Number(age) * 0.015);

  // Adjust the price based on the furnishing condition
  if (furnishing === 'Fully furnished') price *= 1.08;
  else if (furnishing === 'Semi-furnished') price *= 1.03;

  // Add extra cost based on the parking facility
  if (parking === 'Car + Bike') price += 250000;
  else if (parking === 'Car') price += 150000;
  else if (parking === 'Bike') price += 50000;

  // Define additional price values for available amenities
  const amenityBonus = {
    Balcony: 60000,
    Garden: 120000,
    Lift: 150000,
    Security: 80000,
    'Power backup': 100000,
    'Club house': 180000,
  };

  // Add the additional price for each selected amenity
  (amenities || []).forEach((a) => {
    price += amenityBonus[a] || 0;
  });

  // Adjust the price according to the property's locality
  const loc = String(locality || '').toLowerCase();
  if (loc.includes('benz circle')) price *= 1.2;
  else if (loc.includes('mg road')) price *= 1.15;
  else if (loc.includes('patamata')) price *= 1.0;

  // Apply the selected model's price adjustment factor
  const modelFactor = {
    Gradient: 1.0,
    'Random Forest': 0.985,
    'Decision Tree': 0.96,
    Linear: 0.94,
  };
  price *= modelFactor[model] ?? 1.0;

  // Return the final calculated price rounded to an integer
  return Math.round(price);
};

// ---------- CALL FLASK ML API ----------

// Function to calculate the property price using the Flask ML API
const calculatePrice = async (body) => {
  // Prepare the property details before sending them to the ML service
  const payload = buildMlPayload(body);

  try {
    // Create a controller to manage the request timeout
    const controller = new AbortController();

    // Stop the request if the ML service takes more than 5 seconds
    const timeout = setTimeout(() => controller.abort(), 5000);

    // Send property details to the Flask prediction API
    const res = await fetch(`${ML_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    // Clear the timeout after receiving the response
    clearTimeout(timeout);

    // Check whether the ML API returned a successful response
    if (!res.ok) throw new Error(`ML service returned ${res.status}`);

    // Convert the API response into JSON format
    const data = await res.json();

    // Check whether the predicted price is available
    if (!data.estimatedPrice) throw new Error('No estimatedPrice returned');

    // Return the predicted price, model name, and prediction source
    return {
      estimatedPrice: Math.round(Number(data.estimatedPrice)),
      model: data.model || payload.model,
      source: 'ml',
    };
  } catch (err) {
    // Display a warning if the ML service is unavailable
    console.warn('ML service unavailable, using fallback formula:', err.message);

    // Calculate the price using the fallback formula
    return {
      estimatedPrice: fallbackPrice(payload),
      model: payload.model,
      source: 'fallback',
    };
  }
};

// ---------- POST /api/estimate ----------

// API route to predict the property price and save the estimate in MongoDB
router.post('/', auth, async (req, res) => {
  try {
    // Prevent admin accounts from creating user estimates
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot create user estimates' });
    }

    // Get the required property details from the request
    const {
      city,
      locality,
      area,
      bedrooms,
      bathrooms,
      propertyType,
      furnishing,
      parking,
    } = req.body;

    // Check whether all required property details are provided
    if (
      !city ||
      !locality ||
      !area ||
      !bedrooms ||
      !bathrooms ||
      !propertyType ||
      !furnishing ||
      !parking
    ) {
      return res.status(400).json({
        message: 'Please fill in all required property details.',
      });
    }

    // Clean the property details before prediction
    const sanitized = buildMlPayload(req.body);

    // Get the estimated price, model name, and prediction source
    const { estimatedPrice, model, source } = await calculatePrice(sanitized);

    // Save the property details and predicted price in MongoDB
    const estimate = await Estimate.create({
      user: req.userId,
      city: sanitized.city,
      locality: sanitized.locality,
      pinCode: sanitized.pinCode,
      area: sanitized.area,
      bedrooms: sanitized.bedrooms,
      bathrooms: sanitized.bathrooms,
      floors: sanitized.floors,
      propertyType: sanitized.propertyType,
      age: sanitized.age,
      furnishing: sanitized.furnishing,
      parking: sanitized.parking,
      amenities: sanitized.amenities,
      model,
      estimatedPrice,
    });
    try {
  const u = await User.findById(req.userId).select('name email');
  const actor = u?.name || u?.email?.split('@')[0] || 'User';
  await logActivity({
    type: 'prediction_created',
    message: 'House price prediction created',
    actor,
    detail: `${sanitized.bedrooms} BHK, ${sanitized.locality} · ₹${(estimatedPrice / 100000).toFixed(1)} L`,
  });
} catch {}
    // Convert the saved estimate into a normal JavaScript object
    const response = estimate.toObject();

    // Add information about whether ML or fallback calculation was used
    response.predictionSource = source;

    // Return the saved estimate with the predicted price
    res.status(201).json(response);
  } catch (err) {
    // Return an error if prediction or saving fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/history ----------

// API route to get the logged-in user's previous estimates
router.get('/history', auth, async (req, res) => {
  try {
    // Prevent admin accounts from accessing user estimate history
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins do not have user history' });
    }

    // Find the user's estimates and sort them by newest first
    const list = await Estimate.find({ user: req.userId }).sort({ createdAt: -1 });

    // Return the complete estimate history
    res.json(list);
  } catch (err) {
    // Return an error if estimate history cannot be retrieved
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/models/metrics ----------

// API route to get the performance details of trained ML models
router.get('/models/metrics', auth, async (req, res) => {
  try {
    // Check whether the model metrics file exists
    if (!fs.existsSync(METRICS_PATH)) {
      return res.status(404).json({ message: 'Model metrics not found' });
    }

    // Read the model performance data from the JSON file
    const metrics = JSON.parse(fs.readFileSync(METRICS_PATH, 'utf-8'));

    // Return the model performance metrics
    res.json(metrics);
  } catch (err) {
    // Return an error if the metrics cannot be loaded
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/:id ----------

// API route to get a specific property estimate using its ID
router.get('/:id', auth, async (req, res) => {
  try {
    // Prevent admin accounts from accessing user estimates
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admin cannot access user estimate here' });
    }

    // Find the estimate using its ID and logged-in user's ID
    const est = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!est) return res.status(404).json({ message: 'Estimate not found' });

    // Return the selected property estimate
    res.json(est);
  } catch (err) {
    // Return an error if the estimate cannot be retrieved
    res.status(500).json({ message: err.message });
  }
});

// ---------- PATCH /api/estimate/:id/save ----------

// API route to save or unsave a property estimate
router.patch('/:id/save', auth, async (req, res) => {
  try {
    // Prevent admin accounts from saving user estimates
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot save estimates' });
    }

    // Find the estimate belonging to the logged-in user
    const est = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!est) return res.status(404).json({ message: 'Estimate not found' });

    // Change the saved status to its opposite value
    est.saved = !est.saved;

    // Save the updated status in MongoDB
    await est.save();

    // Return the updated estimate
    res.json(est);
  } catch (err) {
    // Return an error if the save status cannot be updated
    res.status(500).json({ message: err.message });
  }
});

// ---------- DELETE /api/estimate/:id ----------

// API route to delete a property estimate
router.delete('/:id', auth, async (req, res) => {
  try {
    // Prevent admin accounts from deleting user estimates
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot delete user estimates' });
    }

    // Find and delete the estimate belonging to the logged-in user
    const deleted = await Estimate.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    // Return an error if the estimate is not found
    if (!deleted) return res.status(404).json({ message: 'Estimate not found' });

    // Send a success message after deleting the estimate
    res.json({ message: 'Deleted' });
  } catch (err) {
    // Return an error if the deletion fails
    res.status(500).json({ message: err.message });
  }
});

// Export the router for use in the main server file
export default router;