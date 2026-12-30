import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import auth from '../middleware/auth.js';
import Estimate from '../models/Estimate.js';

const router = express.Router();

const ML_URL = process.env.ML_URL || 'http://localhost:8000';

// ---------- SANITIZE INPUT FOR FLASK ML ----------
const buildMlPayload = (body) => {
  const rawAmenities = body.amenities;
  const amenities = Array.isArray(rawAmenities)
    ? rawAmenities
    : typeof rawAmenities === 'string' && rawAmenities.trim()
    ? rawAmenities.split(',').map((a) => a.trim()).filter(Boolean)
    : [];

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
const fallbackPrice = (body) => {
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

  let price = Number(area) * 5200;
  price += Number(bedrooms) * 180000;
  price += Number(bathrooms) * 90000;
  price += Math.max(0, Number(floors) - 1) * 120000;
  price *= 1 - Math.min(0.3, Number(age) * 0.015);

  if (furnishing === 'Fully furnished') price *= 1.08;
  else if (furnishing === 'Semi-furnished') price *= 1.03;

  if (parking === 'Car + Bike') price += 250000;
  else if (parking === 'Car') price += 150000;
  else if (parking === 'Bike') price += 50000;

  const amenityBonus = {
    Balcony: 60000,
    Garden: 120000,
    Lift: 150000,
    Security: 80000,
    'Power backup': 100000,
    'Club house': 180000,
  };
  (amenities || []).forEach((a) => {
    price += amenityBonus[a] || 0;
  });

  const loc = String(locality || '').toLowerCase();
  if (loc.includes('benz circle')) price *= 1.2;
  else if (loc.includes('mg road')) price *= 1.15;
  else if (loc.includes('patamata')) price *= 1.0;

  const modelFactor = {
    Gradient: 1.0,
    'Random Forest': 0.985,
    'Decision Tree': 0.96,
    Linear: 0.94,
  };
  price *= modelFactor[model] ?? 1.0;

  return Math.round(price);
};

// ---------- CALL FLASK ML ----------
const predictSingleHome = async (home) => {
  const payload = buildMlPayload(home);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${ML_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`ML service returned ${res.status}`);

    const data = await res.json();
    if (!data.estimatedPrice) throw new Error('No estimatedPrice returned');

    const price = Math.round(Number(data.estimatedPrice));
    return {
      ...payload,
      estimate: price,
      estimatedPrice: price,
      perSqft: Math.round(price / (payload.area || 1)),
      model: data.model || payload.model,
      source: 'ml',
    };
  } catch (err) {
    console.warn('ML unavailable in compare, fallback used:', err.message);
    const price = fallbackPrice(payload);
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
// Supports:
// 1) { ids: [id1, id2, id3] }  -> compare saved DB estimates
// 2) { homes: [ {...}, {...} ] } -> compare raw property inputs via ML
router.post('/', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res
        .status(403)
        .json({ message: 'Admins cannot compare user estimates here' });
    }

    const { ids, estimateIds, homes } = req.body || {};

    // Case 1: Compare saved estimates by IDs from MongoDB
    const requestedIds = ids || estimateIds;
    if (Array.isArray(requestedIds) && requestedIds.length > 0) {
      const validIds = requestedIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .slice(0, 3);

      if (validIds.length < 2) {
        return res
          .status(400)
          .json({ message: 'Please provide at least 2 valid estimate IDs' });
      }

      const docs = await Estimate.find({
        _id: { $in: validIds },
        user: req.userId,
      });

      // Keep order matching requestedIds
      const ordered = validIds
        .map((id) => docs.find((d) => String(d._id) === String(id)))
        .filter(Boolean)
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
          perSqft: Math.round(
            Number(e.estimatedPrice) / (Number(e.area) || 1)
          ),
          createdAt: e.createdAt,
        }));

      if (ordered.length < 2) {
        return res
          .status(404)
          .json({ message: 'Could not find enough matching estimates to compare' });
      }

      return res.json(ordered);
    }

    // Case 2: Compare raw home inputs using ML
    if (!Array.isArray(homes) || homes.length < 2) {
      return res.status(400).json({
        message: 'Provide at least 2 homes or 2 saved estimate IDs to compare',
      });
    }

    const results = await Promise.all(
      homes.slice(0, 3).map((h) => predictSingleHome(h))
    );

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;