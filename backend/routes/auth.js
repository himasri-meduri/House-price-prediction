import 'dotenv/config';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import User from '../models/User.js';
import auth from '../middleware/auth.js';
import { firebaseAuth } from '../firebaseAdmin.js';
import { logActivity } from '../utils/logActivity.js';

// Create an Express router
const router = express.Router();

// Generate a JWT token for the user with a validity of 7 days
const signToken = (id, role = 'user') =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// ---------- AVATAR UPLOAD SETUP ----------

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.userId}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// ---------- REGISTER ----------

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields required' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists)
      return res.status(400).json({ message: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hash,
      role: 'user',
    });

    // Log registration activity
    await logActivity({
      type: 'user_registered',
      message: 'New user registered',
      actor: user.name || user.email,
      detail: user.email,
    });

    res.status(201).json({
      token: signToken(user._id, 'user'),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: 'user',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- LOGIN (User + Admin) ----------

router.post('/login', async (req, res) => {
  try {
    const { email, password, role = 'user' } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    const normalizedEmail = email.toLowerCase().trim();

    // ADMIN LOGIN (env-based)
    if (role === 'admin') {
      const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
      const adminPassword = process.env.ADMIN_PASSWORD || '';

      if (!adminEmail || !adminPassword) {
        return res
          .status(500)
          .json({ message: 'Admin credentials not configured' });
      }

      if (normalizedEmail !== adminEmail || password !== adminPassword) {
        return res.status(401).json({ message: 'Invalid admin credentials' });
      }

      await logActivity({
        type: 'user_login',
        message: 'Admin logged in',
        actor: 'Administrator',
        detail: adminEmail,
      });

      return res.json({
        token: signToken('admin', 'admin'),
        user: {
          id: 'admin',
          name: 'Administrator',
          email: adminEmail,
          role: 'admin',
        },
      });
    }

    // USER LOGIN (DB)
    const user = await User.findOne({ email: normalizedEmail });
    if (!user)
      return res.status(400).json({
        message: 'This email is not registered. Please create an account first.',
      });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: 'Incorrect password' });

    if ((user.role || 'user') === 'admin') {
      return res.status(403).json({
        message: 'Admin accounts must log in via the Admin tab.',
      });
    }

    // Log user login activity
    await logActivity({
      type: 'user_login',
      message: 'User logged in',
      actor: user.name || user.email,
      detail: user.email,
    });

    res.json({
      token: signToken(user._id, 'user'),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        preferredCity: user.preferredCity,
        address: user.address,
        avatar: user.avatar || '',
        role: 'user',
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- GOOGLE LOGIN / REGISTER (Firebase, USER ONLY) ----------

router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'Firebase ID token missing' });
    }

    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const email = decoded.email?.toLowerCase();
    const name = decoded.name || email?.split('@')[0] || 'User';

    if (!email) {
      return res.status(400).json({ message: 'Google account has no email' });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email === adminEmail) {
      return res.status(403).json({
        message: 'Admin accounts must log in with email and password.',
      });
    }

    let isNewUser = false;
    let user = await User.findOne({ email });
    if (!user) {
      isNewUser = true;
      const randomPass = await bcrypt.hash(Math.random().toString(36), 10);
      user = await User.create({
        name,
        email,
        password: randomPass,
        role: 'user',
      });
    }

    if ((user.role || 'user') !== 'user') {
      return res.status(403).json({
        message: 'Admin accounts cannot use Google login.',
      });
    }

    // Log Google registration or login
    await logActivity({
      type: isNewUser ? 'user_registered' : 'user_login',
      message: isNewUser ? 'New user registered (Google)' : 'User logged in (Google)',
      actor: user.name || user.email,
      detail: user.email,
    });

    res.json({
      token: signToken(user._id, 'user'),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        preferredCity: user.preferredCity,
        address: user.address,
        avatar: user.avatar || '',
        role: 'user',
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(400).json({ message: 'Google login failed: ' + err.message });
  }
});

// ---------- FORGOT PASSWORD ----------

router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email.toLowerCase() === adminEmail) {
      return res
        .status(403)
        .json({ message: 'Admin password cannot be reset here.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res
        .status(404)
        .json({ message: 'No account found with this email' });

    res.json({ message: 'Email verified. You can set a new password.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- RESET PASSWORD ----------

router.post('/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !newPassword)
      return res
        .status(400)
        .json({ message: 'Email and new password required' });

    if (newPassword.length < 6)
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email.toLowerCase() === adminEmail) {
      return res
        .status(403)
        .json({ message: 'Admin password cannot be reset here.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user)
      return res
        .status(404)
        .json({ message: 'No account found with this email' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({
      message: 'Password updated successfully. You can log in now.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- ME ----------

router.get('/me', auth, async (req, res) => {
  if (req.role === 'admin') {
    return res.json({
      id: 'admin',
      name: 'Administrator',
      email: (process.env.ADMIN_EMAIL || '').toLowerCase(),
      role: 'admin',
    });
  }

  const user = await User.findById(req.userId).select('-password');
  if (!user) return res.status(404).json({ message: 'User not found' });

  res.json(user);
});

// ---------- UPDATE PROFILE ----------

router.put('/profile', auth, async (req, res) => {
  if (req.role === 'admin') {
    return res
      .status(403)
      .json({ message: 'Admin profile cannot be edited here' });
  }

  try {
    const {
      name,
      username,
      phone,
      preferredCity,
      address,
      addressLine,
      city,
      state,
      pinCode,
      propertyInterest,
      bio,
    } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        name,
        username,
        phone,
        preferredCity,
        address,
        addressLine,
        city,
        state,
        pinCode,
        propertyInterest,
        bio,
      },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- AVATAR UPLOAD ----------

router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res
        .status(403)
        .json({ message: 'Admin photo cannot be changed' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatar: avatarUrl },
      { new: true }
    ).select('-password');

    res.json({ avatar: avatarUrl, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- AVATAR REMOVE ----------

router.delete('/avatar', auth, async (req, res) => {
  try {
    if (req.role === 'admin') {
      return res.status(403).json({ message: 'Admin photo cannot be changed' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatar: '' },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ avatar: '', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;