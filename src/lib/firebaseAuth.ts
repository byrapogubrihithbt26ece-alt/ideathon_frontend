import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
  type Auth,
  type ConfirmationResult,
} from 'firebase/auth';
import {
  firebaseConfig,
  isFirebaseConfigPlaceholder,
  MOCK_SESSION_STORAGE_KEY,
  PHONE_STORAGE_KEY,
  USE_MOCK_BACKEND,
} from '../config/authConfig';
import { mapFirebaseAuthError } from '../utils/authValidation';

export interface VerifiedPhoneSession {
  phoneNumber: string;
  idToken: string;
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let recaptchaVerifier: RecaptchaVerifier | null = null;
let confirmationResult: ConfirmationResult | null = null;
let pendingMockPhone: string | null = null;

function isMockOtpMode(): boolean {
  return USE_MOCK_BACKEND && isFirebaseConfigPlaceholder();
}

function getFirebaseAuth(): Auth {
  if (firebaseAuth) return firebaseAuth;
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(firebaseApp);
  firebaseAuth.useDeviceLanguage();
  return firebaseAuth;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function savePhoneToStorage(phoneNumber: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PHONE_STORAGE_KEY, phoneNumber);
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

export function readSavedPhone(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(PHONE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function clearSavedPhone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PHONE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function setMockSessionActive(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.localStorage.setItem(MOCK_SESSION_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(MOCK_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function isMockSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MOCK_SESSION_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function resetRecaptcha(): void {
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      // Ignore cleanup failures if container already unmounted
    }
    recaptchaVerifier = null;
  }
}

function ensureRecaptcha(containerId: string): RecaptchaVerifier {
  const auth = getFirebaseAuth();
  if (recaptchaVerifier) return recaptchaVerifier;

  const container = document.getElementById(containerId);
  if (!container) {
    throw new Error('Security check container is missing. Please reload the page.');
  }

  recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  return recaptchaVerifier;
}

export async function sendFirebaseOtp(
  e164PhoneNumber: string,
  recaptchaContainerId: string,
): Promise<void> {
  if (isMockOtpMode()) {
    await wait(350);
    pendingMockPhone = e164PhoneNumber;
    return;
  }

  try {
    const auth = getFirebaseAuth();
    // Recreate invisible verifier on retries/resends to avoid stale tokens
    resetRecaptcha();
    const verifier = ensureRecaptcha(recaptchaContainerId);
    confirmationResult = await signInWithPhoneNumber(auth, e164PhoneNumber, verifier);
  } catch (err) {
    resetRecaptcha();
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function confirmFirebaseOtp(code: string): Promise<VerifiedPhoneSession> {
  if (isMockOtpMode()) {
    await wait(350);
    if (code === '000000') {
      throw new Error(
        mapFirebaseAuthError({ code: 'auth/invalid-verification-code' }),
      );
    }
    const phoneNumber = pendingMockPhone || readSavedPhone();
    if (!phoneNumber) {
      throw new Error('Session expired. Please enter your phone number again.');
    }
    savePhoneToStorage(phoneNumber);
    setMockSessionActive(true);
    return {
      phoneNumber,
      idToken: `mock-firebase-token-${phoneNumber.replace(/\D/g, '')}`,
    };
  }

  if (!confirmationResult) {
    throw new Error('OTP session expired. Please request a new OTP.');
  }

  try {
    const credential = await confirmationResult.confirm(code);
    const idToken = await credential.user.getIdToken();
    const phoneNumber = credential.user.phoneNumber || readSavedPhone() || '';
    if (phoneNumber) {
      savePhoneToStorage(phoneNumber);
    }
    return { phoneNumber, idToken };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string> {
  if (isMockOtpMode()) {
    const phone = readSavedPhone() || pendingMockPhone || '';
    return `mock-firebase-token-${phone.replace(/\D/g, '')}`;
  }

  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Your login session has expired. Please sign in again.');
  }
  return user.getIdToken(forceRefresh);
}

export function subscribeToFirebaseAuth(
  onState: (session: VerifiedPhoneSession | null) => void,
): () => void {
  if (isMockOtpMode()) {
    const timer = window.setTimeout(() => {
      const savedPhone = readSavedPhone();
      if (isMockSessionActive() && savedPhone) {
        onState({
          phoneNumber: savedPhone,
          idToken: `mock-firebase-token-${savedPhone.replace(/\D/g, '')}`,
        });
      } else {
        onState(null);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }

  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onState(null);
      return;
    }
    try {
      const idToken = await user.getIdToken();
      const phoneNumber = user.phoneNumber || readSavedPhone() || '';
      onState({ phoneNumber, idToken });
    } catch {
      onState(null);
    }
  });
}

export async function signOutFirebase(): Promise<void> {
  resetRecaptcha();
  confirmationResult = null;
  pendingMockPhone = null;

  if (isMockOtpMode()) {
    setMockSessionActive(false);
    clearSavedPhone();
    return;
  }

  try {
    const auth = getFirebaseAuth();
    await signOut(auth);
  } finally {
    clearSavedPhone();
  }
}
