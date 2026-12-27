/**
 * Single configuration file for Firebase Phone Auth and your REST backend.
 * Replace the placeholder values below with your own Firebase project keys
 * and deployed backend base URL before setting USE_MOCK_BACKEND to false.
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://ideathon-backend-7gbf.onrender.com';

/**
 * When true:
 * - Phone numbers ending in "0" simulate an existing user from mock auth.
 * - Any other phone number simulates a new user (routes to Registration).
 * - When firebaseConfig still contains placeholder values, OTP verification is
 *   simulated locally (enter any 6 digits except "000000").
 *
 * Set VITE_USE_MOCK_BACKEND=false when connecting to live Firebase Phone Auth.
 */
export const USE_MOCK_BACKEND =
  import.meta.env.VITE_USE_MOCK_BACKEND !== 'false';

export const DEFAULT_COUNTRY_CODE = '+91';
export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 30;

export const PHONE_STORAGE_KEY = 'cropcycle_auth_phone';
export const MOCK_SESSION_STORAGE_KEY = 'cropcycle_mock_auth_session';
export const MOCK_USERS_STORAGE_KEY = 'cropcycle_mock_auth_users';

export const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export function isFirebaseConfigPlaceholder(): boolean {
  return (
    !firebaseConfig.apiKey ||
    firebaseConfig.apiKey.startsWith('YOUR_') ||
    !firebaseConfig.projectId ||
    firebaseConfig.projectId.startsWith('YOUR_')
  );
}
