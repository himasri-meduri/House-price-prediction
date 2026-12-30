import 'dotenv/config';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Initialize Firebase Admin only if it has not been initialized already
if (!getApps().length) {
  initializeApp({
    // Use service account credentials from environment variables
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,

      // Convert escaped newline characters into actual newlines
      // so the private key can be read correctly
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

// Export Firebase Authentication to use in other backend files
export const firebaseAuth = getAuth();