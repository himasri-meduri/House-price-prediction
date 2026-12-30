// server/middleware/auth.js

import jwt from 'jsonwebtoken';

// Middleware to verify the user's JWT token
export default function auth(req, res, next) {
  // Get the authorization header from the request
  const header = req.headers.authorization || '';

  // Extract the token from the Bearer authorization header
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  // Stop the request if no token is provided
  if (!token) return res.status(401).json({ message: 'No token' });

  try {
    // Verify the token using the secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Store the user's ID in the request
    req.userId = decoded.id;

    // Store the user's role, defaulting to 'user'
    req.role = decoded.role || 'user';

    // Continue to the next middleware or route
    next();
  } catch {
    // Return an error if the token is invalid or expired
    return res.status(401).json({ message: 'Invalid token' });
  }
}

// Middleware to allow access only to admin users
export function adminOnly(req, res, next) {
  // Check whether the logged-in user has an admin role
  if (req.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  // Continue if the user is an admin
  next();
}