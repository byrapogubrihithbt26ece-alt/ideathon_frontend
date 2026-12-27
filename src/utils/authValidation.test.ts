import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDisplayPhone,
  formatE164Phone,
  getLandingPageForRole,
  isMockExistingPhone,
  mapFirebaseAuthError,
  normalizeCountryCode,
  validateOtpCode,
  validatePhoneNumber,
  validateRegistrationForm,
} from './authValidation';

test('normalizeCountryCode and formatE164Phone produce clean E.164 numbers', () => {
  assert.equal(normalizeCountryCode('91'), '+91');
  assert.equal(normalizeCountryCode(' +91 '), '+91');
  assert.equal(formatE164Phone('+91', '98765 43210'), '+919876543210');
  assert.equal(formatDisplayPhone('+919876543210'), '+91 98765 43210');
});

test('validatePhoneNumber enforces Indian 10-digit mobile rules and international fallback', () => {
  assert.equal(validatePhoneNumber('+91', '9876543210'), null);
  assert.ok(validatePhoneNumber('+91', '1234567890'));
  assert.ok(validatePhoneNumber('+91', '98765'));
  assert.equal(validatePhoneNumber('+1', '4155550199'), null);
  assert.ok(validatePhoneNumber('', '9876543210'));
});

test('validateOtpCode requires exactly 6 digits', () => {
  assert.equal(validateOtpCode('123456'), null);
  assert.ok(validateOtpCode('12345'));
  assert.ok(validateOtpCode('abcdef'));
});

test('validateRegistrationForm checks name, role, and language', () => {
  assert.equal(
    validateRegistrationForm({ name: 'Asha Devi', role: 'farmer', language: 'hi' }),
    null,
  );
  assert.ok(validateRegistrationForm({ name: 'A', role: 'farmer', language: 'en' }));
  assert.ok(validateRegistrationForm({ name: 'Asha', role: '', language: 'en' }));
  assert.ok(validateRegistrationForm({ name: 'Asha', role: 'buyer', language: '' }));
});

test('isMockExistingPhone treats numbers ending in 0 as existing users', () => {
  assert.equal(isMockExistingPhone('+919876543210'), true);
  assert.equal(isMockExistingPhone('+919876543215'), false);
  assert.equal(isMockExistingPhone('+919876543219'), false);
});

test('getLandingPageForRole routes each role to the matching site page', () => {
  assert.equal(getLandingPageForRole('farmer'), 'home');
  assert.equal(getLandingPageForRole('buyer'), 'market');
  assert.equal(getLandingPageForRole('officer'), 'officer');
});

test('mapFirebaseAuthError returns friendly messages for common Firebase codes', () => {
  assert.match(
    mapFirebaseAuthError({ code: 'auth/invalid-verification-code' }),
    /Incorrect OTP/i,
  );
  assert.match(mapFirebaseAuthError({ code: 'auth/code-expired' }), /expired/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/too-many-requests' }), /Too many/i);
  assert.match(mapFirebaseAuthError({ code: 'auth/network-request-failed' }), /Network/i);
});
