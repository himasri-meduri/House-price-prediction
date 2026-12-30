import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import auth from '../middleware/auth.js';
import Estimate from '../models/Estimate.js';

// Create an Express router
const router = express.Router();

// Get the machine learning API URL from environment variables
const ML_URL = process.env.ML_URL || 'http://localhost:8000';

// ---------- SANITIZE INPUT FOR FLASK ML ----------

// Function to clean and prepare property details before sending them to the ML model
const buildMlPayload = (body) => {
  // Get the amenities provided by the user
  const rawAmenities = body.amenities;

  // Convert amenities into an array if they are provided as a string
  const amenities = Array.isArray(rawAmenities)
    ? rawAmenities
    : typeof rawAmenities === 'string' && rawAmenities.trim()
    ? rawAmenities.split(',').map((a) => a.trim()).filter(Boolean)
    : [];

  // Return cleaned property details in the required format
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

// ---------- FALLBACK FORMULA ----------

// Function to calculate the property price when the ML service is unavailable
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

  // Reduce the property price based on its age
  price *= 1 - Math.min(0.3, Number(age) * 0.015);

  // Adjust the price based on the furnishing condition
  if (furnishing === 'Fully furnished') price *= 1.08;
  else if (furnishing === 'Semi-furnished') price *= 1.03;

  // Add extra cost based on the available parking facility
  if (parking === 'Car + Bike') price += 250000;
  else if (parking === 'Car') price += 150000;
  else if (parking === 'Bike') price += 50000;

  // Define additional price values for different amenities
  const amenityBonus = {
    Balcony: 60000,
    Garden: 120000,
    Lift: 150000,
    Security: 80000,
    'Power backup': 100000,
    'Club house': 180000,
  };

  // Add the additional price for each available amenity
  (amenities || []).forEach((a) => {
    price += amenityBonus[a] || 0;
  });

  // Adjust the price based on the property's locality
  const loc = String(locality || '').toLowerCase();
  if (loc.includes('benz circle')) price *= 1.2;
  else if (loc.includes('mg road')) price *= 1.15;
  else if (loc.includes('patamata')) price *= 1.0;

  // Apply the selected machine learning model's price factor
  const modelFactor = {
    Gradient: 1.0,
    'Random Forest': 0.985,
    'Decision Tree': 0.96,
    Linear: 0.94,
  };
  price *= modelFactor[model] ?? 1.0;

  // Return the final price rounded to the nearest integer
  return Math.round(price);
};

// ---------- CALL FLASK ML ----------

// Function to get the predicted price of a single property from the ML API
const predictSingleHome = async (home) => {
  // Prepare and clean the property details
  const payload = buildMlPayload(home);

  try {
    // Create a controller to handle request timeouts
    const controller = new AbortController();

    // Stop the ML request if it takes more than 5 seconds
    const timeout = setTimeout(() => controller.abort(), 5000);

    // Send the property details to the Flask prediction API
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

    // Round the predicted property price
    const price = Math.round(Number(data.estimatedPrice));

    // Return the prediction details along with the price per square foot
    return {
      ...payload,
      estimate: price,
      estimatedPrice: price,
      perSqft: Math.round(price / (payload.area || 1)),
      model: data.model || payload.model,
      source: 'ml',
    };
  } catch (err) {
    // Display a warning if the ML service is unavailable
    console.warn('ML unavailable in compare, fallback used:', err.message);

    // Calculate the property price using the fallback formula
    const price = fallbackPrice(payload);

    // Return the fallback prediction details
    return {
      ...payload,
      estimate: price,
      estimatedPrice: price,
      perSqft: Math.round(price / (payload.area || 1)),
      model: payload.model,
      source: 'fallback',
    };
  }
};

// ---------- POST /api/compare ----------

// API route to compare multiple property estimates
// Supports saved estimate IDs or new property details
router.post('/', auth, async (req, res) => {
  try {
    // Prevent admin accounts from using the property comparison feature
    if (req.role === 'admin') {
      return res
        .status(403)
        .json({ message: 'Admins cannot compare user estimates here' });
    }

    // Get estimate IDs or property details from the request
    const { ids, estimateIds, homes } = req.body || {};

    // Case 1: Compare saved estimates by IDs from MongoDB

    // Accept either ids or estimateIds from the request
    const requestedIds = ids || estimateIds;

    if (Array.isArray(requestedIds) && requestedIds.length > 0) {
      // Filter valid MongoDB IDs and limit the comparison to 3 properties
      const validIds = requestedIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .slice(0, 3);

      // Check whether at least two valid IDs are provided
      if (validIds.length < 2) {
        return res
          .status(400)
          .json({ message: 'Please provide at least 2 valid estimate IDs' });
      }

      // Find the saved estimates belonging to the logged-in user
      const docs = await Estimate.find({
        _id: { $in: validIds },
        user: req.userId,
      });

      // Arrange the estimates in the same order as the requested IDs
      const ordered = validIds
        .map((id) => docs.find((d) => String(d._id) === String(id)))
        .filter(Boolean)

        // Prepare the selected estimate details for comparison
        .map((e) => ({
          id: e._id,
          city: e.city,
          locality: e.locality,
          pinCode: e.pinCode,
          area: e.area,
          bedrooms: e.bedrooms,
          bathrooms: e.bathrooms,
          floors: e.floors,
          propertyType: e.propertyType,
          age: e.age,
          furnishing: e.furnishing,
          parking: e.parking,
          amenities: e.amenities || [],
          model: e.model || 'Gradient',
          estimate: e.estimatedPrice,
          estimatedPrice: e.estimatedPrice,

          // Calculate the estimated price per square foot
          perSqft: Math.round(
            Number(e.estimatedPrice) / (Number(e.area) || 1)
          ),

          // Include the date when the estimate was created
          createdAt: e.createdAt,
        }));

      // Check whether enough matching estimates were found
      if (ordered.length < 2) {
        return res
          .status(404)
          .json({ message: 'Could not find enough matching estimates to compare' });
      }

      // Return the saved property estimates for comparison
      return res.json(ordered);
    }

    // Case 2: Compare new property inputs using the ML model

    // Check whether at least two property details are provided
    if (!Array.isArray(homes) || homes.length < 2) {
      return res.status(400).json({
        message: 'Provide at least 2 homes or 2 saved estimate IDs to compare',
      });
    }

    // Generate predictions for up to three properties simultaneously
    const results = await Promise.all(
      homes.slice(0, 3).map((h) => predictSingleHome(h))
    );

    // Return all property comparison results
    res.json(results);
  } catch (err) {
    // Return an error if the comparison process fails
    res.status(500).json({ message: err.message });
  }
});

// Export the router for use in the main server file
export default router;