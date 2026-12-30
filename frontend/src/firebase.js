// Import Firebase app initialization function
import { initializeApp } from 'firebase/app';

// Import Firebase authentication functions
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

// Firebase configuration details are loaded from environment variables
// These values are stored in the frontend .env file
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize the Firebase application with the given configuration
const app = initializeApp(firebaseConfig);

// Create and export the Firebase authentication instance
export const auth = getAuth(app);

// Create and export the Google login provider
export const googleProvider = new GoogleAuthProvider();