import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import auth from '../middleware/auth.js';
import Estimate from '../models/Estimate.js';

const router = express.Router();

const ML_URL = process.env.ML_URL || 'http://localhost:8000';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const METRICS_PATH = path.resolve(__dirname, '../../ml/models/metrics.json');

// ---------- SANITIZE INPUT FOR FLASK ----------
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

// ---------- FALLBACK FORMULA (if Flask is down) ----------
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

// ---------- CALL FLASK ML API ----------
const calculatePrice = async (body) => {
  const payload = buildMlPayload(body);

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

    return {
      estimatedPrice: Math.round(Number(data.estimatedPrice)),
      model: data.model || payload.model,
      source: 'ml',
    };
  } catch (err) {
    console.warn('ML service unavailable, using fallback formula:', err.message);
    return {
      estimatedPrice: fallbackPrice(payload),
      model: payload.model,
      source: 'fallback',
    };
  }
};

// ---------- POST /api/estimate ----------
// Calculates price using trained ML model AND saves to MongoDB
router.post('/', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot create user estimates' });
    }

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

    const sanitized = buildMlPayload(req.body);
    const { estimatedPrice, model, source } = await calculatePrice(sanitized);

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

    const response = estimate.toObject();
    response.predictionSource = source;

    res.status(201).json(response);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/history ----------
router.get('/history', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins do not have user history' });
    }

    const list = await Estimate.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/models/metrics ----------
router.get('/models/metrics', auth, async (req, res) => {
  try {
    if (!fs.existsSync(METRICS_PATH)) {
      return res.status(404).json({ message: 'Model metrics not found' });
    }
    const metrics = JSON.parse(fs.readFileSync(METRICS_PATH, 'utf-8'));
    res.json(metrics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- GET /api/estimate/:id ----------
router.get('/:id', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admin cannot access user estimate here' });
    }

    const est = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!est) return res.status(404).json({ message: 'Estimate not found' });
    res.json(est);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- PATCH /api/estimate/:id/save ----------
router.patch('/:id/save', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot save estimates' });
    }

    const est = await Estimate.findOne({
      _id: req.params.id,
      user: req.userId,
    });

    if (!est) return res.status(404).json({ message: 'Estimate not found' });

    est.saved = !est.saved;
    await est.save();
    res.json(est);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- DELETE /api/estimate/:id ----------
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot delete user estimates' });
    }

    const deleted = await Estimate.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!deleted) return res.status(404).json({ message: 'Estimate not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;