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

// Create an Express router
const router = express.Router();

// Generate a JWT token for the user with a validity of 7 days
const signToken = (id, role = 'user') =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// ---------- AVATAR UPLOAD SETUP ----------

// Define the folder path for storing uploaded profile pictures
const uploadDir = path.join(process.cwd(), 'uploads');

// Create the uploads folder if it does not already exist
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Configure storage settings for uploaded images
const storage = multer.diskStorage({
  // Set the destination folder for uploaded images
  destination: (req, file, cb) => cb(null, uploadDir),

  // Generate a unique filename for each uploaded image
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.userId}-${Date.now()}${ext}`);
  },
});

// Configure Multer for handling avatar uploads
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maximum file size is 5MB

  // Allow only image files to be uploaded
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// ---------- REGISTER ----------

// API route for creating a new user account
router.post('/register', async (req, res) => {
  try {
    // Get the user's name, email, and password from the request
    const { name, email, password } = req.body;

    // Check whether all required fields are provided
    if (!name || !email || !password)
      return res.status(400).json({ message: 'All fields required' });

    // Check whether the email is already registered
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists)
      return res.status(400).json({ message: 'Email already registered' });

    // Encrypt the password before saving it in the database
    const hash = await bcrypt.hash(password, 10);

    // Create a new user account in MongoDB
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hash,
      role: 'user',
    });

    // Send the JWT token and newly registered user details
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
    // Send an error response if registration fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- LOGIN (User + Admin) ----------

// API route for user and admin login
router.post('/login', async (req, res) => {
  try {
    // Get login details and role from the request
    const { email, password, role = 'user' } = req.body;

    // Check whether email and password are provided
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    // Convert the email to lowercase and remove extra spaces
    const normalizedEmail = email.toLowerCase().trim();

    // ADMIN LOGIN (env-based)

    // Handle admin login using credentials stored in environment variables
    if (role === 'admin') {
      const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
      const adminPassword = process.env.ADMIN_PASSWORD || '';

      // Check whether admin credentials are configured
      if (!adminEmail || !adminPassword) {
        return res
          .status(500)
          .json({ message: 'Admin credentials not configured' });
      }

      // Verify the entered admin email and password
      if (normalizedEmail !== adminEmail || password !== adminPassword) {
        return res.status(401).json({ message: 'Invalid admin credentials' });
      }

      // Generate an admin token and return admin details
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

    // Find the registered user using their email
    const user = await User.findOne({ email: normalizedEmail });

    // Return an error if the email is not registered
    if (!user)
      return res.status(400).json({
        message: 'This email is not registered. Please create an account first.',
      });

    // Compare the entered password with the stored encrypted password
    const ok = await bcrypt.compare(password, user.password);

    // Return an error if the password does not match
    if (!ok) return res.status(400).json({ message: 'Incorrect password' });

    // Prevent admin accounts from logging in through the user login tab
    if ((user.role || 'user') === 'admin') {
      return res.status(403).json({
        message: 'Admin accounts must log in via the Admin tab.',
      });
    }

    // Generate a user token and return the user's profile details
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
    // Send an error response if login fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- GOOGLE LOGIN / REGISTER (Firebase, USER ONLY) ----------

// API route for signing in or registering through Google
router.post('/google', async (req, res) => {
  try {
    // Get the Firebase ID token from the request
    const { idToken } = req.body;

    // Check whether the Firebase token is provided
    if (!idToken) {
      return res.status(400).json({ message: 'Firebase ID token missing' });
    }

    // Verify the Firebase token and get Google account details
    const decoded = await firebaseAuth.verifyIdToken(idToken);

    // Extract the email and name from the verified account
    const email = decoded.email?.toLowerCase();
    const name = decoded.name || email?.split('@')[0] || 'User';

    // Check whether the Google account has an email
    if (!email) {
      return res.status(400).json({ message: 'Google account has no email' });
    }

    // Prevent the admin account from using Google login
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email === adminEmail) {
      return res.status(403).json({
        message: 'Admin accounts must log in with email and password.',
      });
    }

    // Check whether the Google account already exists in the database
    let user = await User.findOne({ email });

    // Create a new user if the account does not exist
    if (!user) {
      const randomPass = await bcrypt.hash(Math.random().toString(36), 10);
      user = await User.create({
        name,
        email,
        password: randomPass,
        role: 'user',
      });
    }

    // Allow only normal users to continue with Google login
    if ((user.role || 'user') !== 'user') {
      return res.status(403).json({
        message: 'Admin accounts cannot use Google login.',
      });
    }

    // Generate a JWT token and return the user's details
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
    // Return an error if Google authentication fails
    res.status(400).json({ message: 'Google login failed: ' + err.message });
  }
});

// ---------- FORGOT PASSWORD ----------

// API route to check the email before resetting the password
router.post('/forgot-password', async (req, res) => {
  try {
    // Get the email from the request
    const { email } = req.body;

    // Check whether the email is provided
    if (!email) return res.status(400).json({ message: 'Email is required' });

    // Prevent admin password reset through this route
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email.toLowerCase() === adminEmail) {
      return res
        .status(403)
        .json({ message: 'Admin password cannot be reset here.' });
    }

    // Check whether the email exists in the database
    const user = await User.findOne({ email: email.toLowerCase() });

    // Return an error if no account is found
    if (!user)
      return res
        .status(404)
        .json({ message: 'No account found with this email' });

    // Confirm that the email exists
    res.json({ message: 'Email verified. You can set a new password.' });
  } catch (err) {
    // Return an error if the email verification fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- RESET PASSWORD ----------

// API route to update the user's password
router.post('/reset-password', async (req, res) => {
  try {
    // Get the email and new password from the request
    const { email, newPassword } = req.body;

    // Check whether both fields are provided
    if (!email || !newPassword)
      return res
        .status(400)
        .json({ message: 'Email and new password required' });

    // Check whether the new password has at least 6 characters
    if (newPassword.length < 6)
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters' });

    // Prevent admin password reset through this route
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (email.toLowerCase() === adminEmail) {
      return res
        .status(403)
        .json({ message: 'Admin password cannot be reset here.' });
    }

    // Find the user account using the provided email
    const user = await User.findOne({ email: email.toLowerCase() });

    // Return an error if the account does not exist
    if (!user)
      return res
        .status(404)
        .json({ message: 'No account found with this email' });

    // Encrypt the new password before updating the database
    user.password = await bcrypt.hash(newPassword, 10);

    // Save the updated password in MongoDB
    await user.save();

    // Send a success message after updating the password
    res.json({
      message: 'Password updated successfully. You can log in now.',
    });
  } catch (err) {
    // Return an error if password reset fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- ME ----------

// API route to get the currently logged-in user's details
router.get('/me', auth, async (req, res) => {

  // Return admin details if the logged-in account is an admin
  if (req.role === 'admin') {
    return res.json({
      id: 'admin',
      name: 'Administrator',
      email: (process.env.ADMIN_EMAIL || '').toLowerCase(),
      role: 'admin',
    });
  }

  // Find the logged-in user and exclude the password
  const user = await User.findById(req.userId).select('-password');

  // Return an error if the user does not exist
  if (!user) return res.status(404).json({ message: 'User not found' });

  // Send the user's profile details
  res.json(user);
});

// ---------- UPDATE PROFILE ----------

// API route to update the logged-in user's profile
router.put('/profile', auth, async (req, res) => {

  // Prevent admin accounts from editing their profile through this route
  if (req.role === 'admin') {
    return res
      .status(403)
      .json({ message: 'Admin profile cannot be edited here' });
  }

  try {
    // Get the updated profile details from the request
    const {
      name,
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

    // Find the user and update their profile information
    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        name,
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

    // Return the updated user details
    res.json(user);
  } catch (err) {
    // Return an error if profile updating fails
    res.status(500).json({ message: err.message });
  }
});

// ---------- AVATAR UPLOAD ----------

// API route to upload and update the user's profile picture
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    // Prevent admin accounts from changing their profile picture
    if (req.role === 'admin') {
      return res
        .status(403)
        .json({ message: 'Admin photo cannot be changed' });
    }

    // Check whether an image file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    // Generate the URL for accessing the uploaded profile picture
    const avatarUrl = `/uploads/${req.file.filename}`;

    // Update the user's avatar URL in the database
    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatar: avatarUrl },
      { new: true }
    ).select('-password');

    // Return the updated avatar URL and user details
    res.json({ avatar: avatarUrl, user });
  } catch (err) {
    // Return an error if avatar uploading fails
    res.status(500).json({ message: err.message });
  }
});

// Export the router for use in the main server file
export default router;