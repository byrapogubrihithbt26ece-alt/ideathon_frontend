import { OTP_LENGTH } from '../config/authConfig';
import type { Language } from '../data/cropData';
import type { RegisterPayload, UserRole } from '../types/auth';
import type { WebPage } from '../components/WebLayout';

export function normalizeCountryCode(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return `+${digits.slice(0, 4)}`;
}

export function sanitizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 15);
}

export function formatE164Phone(countryCode: string, localDigits: string): string {
  const cc = normalizeCountryCode(countryCode);
  const digits = sanitizePhoneDigits(localDigits);
  return `${cc}${digits}`;
}

export function validatePhoneNumber(
  countryCode: string,
  localDigits: string,
): string | null {
  const cc = normalizeCountryCode(countryCode);
  const digits = sanitizePhoneDigits(localDigits);

  if (!cc || cc.length < 2) {
    return 'Please enter a valid country code (for example, +91).';
  }
  if (!digits) {
    return 'Please enter your mobile number.';
  }
  if (cc === '+91') {
    if (digits.length !== 10) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (!/^[6-9]/.test(digits)) {
      return 'Indian mobile numbers must start with 6, 7, 8, or 9.';
    }
    return null;
  }
  if (digits.length < 6 || digits.length > 14) {
    return 'Please enter a valid mobile number (6 to 14 digits).';
  }
  return null;
}

export function validateOtpCode(raw: string): string | null {
  const clean = raw.replace(/\D/g, '');
  if (clean.length !== OTP_LENGTH) {
    return `Please enter the complete ${OTP_LENGTH}-digit OTP code.`;
  }
  return null;
}

export function validateRegistrationForm(input: {
  name: string;
  role: UserRole | '';
  language: Language | '';
}): string | null {
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (trimmedName.length > 80) {
    return 'Name is too long. Please use 80 characters or fewer.';
  }
  if (!input.role) {
    return 'Please choose your role: Farmer, Buyer, or Officer.';
  }
  if (!input.language) {
    return 'Please select your preferred language.';
  }
  return null;
}

/**
 * Mock backend rule: numbers ending in "0" are existing users; all others are new.
 */
export function isMockExistingPhone(phoneNumber: string): boolean {
  const digits = phoneNumber.replace(/\D/g, '');
  return digits.length > 0 && digits.endsWith('0');
}

/**
 * Maps an authenticated user's role to the matching landing page on the main site.
 */
export function getLandingPageForRole(role: UserRole): WebPage {
  switch (role) {
    case 'buyer':
      return 'market';
    case 'officer':
      return 'officer';
    case 'farmer':
    default:
      return 'home';
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'buyer':
      return 'Buyer';
    case 'officer':
      return 'Officer';
    case 'farmer':
    default:
      return 'Farmer';
  }
}

export function formatDisplayPhone(e164: string): string {
  if (/^\+91\d{10}$/.test(e164)) {
    return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  }
  return e164;
}

export function buildRegisterPayload(
  name: string,
  role: UserRole,
  language: Language,
  phoneNumber: string,
): RegisterPayload {
  return {
    name: name.trim(),
    role,
    language,
    phoneNumber,
  };
}

/**
 * Unified generic login error text to prevent user enumeration or leaking auth failure reasons.
 */
export const GENERIC_LOGIN_ERROR =
  'Invalid credentials or verification failed. Please check your details and try again.';

export function mapFirebaseAuthError(_err: unknown): string {
  return GENERIC_LOGIN_ERROR;
}
