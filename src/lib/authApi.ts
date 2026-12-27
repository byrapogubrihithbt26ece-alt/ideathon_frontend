import {
  API_BASE_URL,
  USE_MOCK_BACKEND,
} from '../config/authConfig';
import type {
  AppUser,
  RegisterPayload,
  RegisterResponse,
  VerifyResponse,
} from '../types/auth';
import {
  mockRegisterDefaultFarmer,
  mockVerifyUserByPhone,
} from './api.mock';

export type ApiErrorKind = 'network' | 'server' | 'unauthorized' | 'validation';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(message: string, kind: ApiErrorKind, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

// Mock user storage lives in src/lib/api.mock.ts (localStorage key: cropcycle_role_mock_store_v1).

function isValidUser(value: unknown): value is AppUser {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.phoneNumber === 'string' &&
    (candidate.role === 'buyer' ||
      candidate.role === 'farmer' ||
      candidate.role === 'officer') &&
    typeof candidate.language === 'string'
  );
}

async function postJson<T>(
  path: string,
  body: unknown,
  firebaseIdToken: string,
): Promise<T> {
  const baseUrl = API_BASE_URL.replace(/\/+$/, '');
  const url = `${baseUrl}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${firebaseIdToken}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your internet connection and tap Retry.',
      'network',
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new ApiError(
      'Your verification token was rejected by the server. Please tap Retry or sign in again.',
      'unauthorized',
      response.status,
    );
  }

  if (response.status >= 400 && response.status < 500) {
    throw new ApiError(
      'The server could not process your request. Please check your details and try again.',
      'validation',
      response.status,
    );
  }

  if (!response.ok) {
    throw new ApiError(
      'The server is temporarily unavailable. Please tap Retry in a moment.',
      'server',
      response.status,
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(
      'Received an unexpected response from the server. Please tap Retry.',
      'server',
      response.status,
    );
  }
}

import { GENERIC_LOGIN_ERROR } from '../utils/authValidation';

function normalizeBackendLanguageToFrontend(lang: string): AppUser['language'] {
  if (lang === 'do') return 'doi';
  if (lang === 'hi' || lang === 'pa' || lang === 'doi') return lang;
  return 'en';
}

function normalizeFrontendLanguageToBackend(lang: string): string {
  return lang === 'doi' ? 'do' : lang;
}

function mapBackendUser(raw: Record<string, unknown>): AppUser | null {
  const phone = typeof raw.phoneNumber === 'string' ? raw.phoneNumber : typeof raw.phone === 'string' ? raw.phone : null;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    !phone ||
    (raw.role !== 'buyer' && raw.role !== 'farmer' && raw.role !== 'officer')
  ) {
    return null;
  }
  return {
    id: raw.id,
    name: raw.name,
    phoneNumber: phone,
    role: raw.role,
    language: normalizeBackendLanguageToFrontend(typeof raw.language === 'string' ? raw.language : 'en'),
    village: typeof raw.village === 'string' ? raw.village : undefined,
  };
}

/**
 * Calls POST /users/verify on the FastAPI backend with { token }.
 * Returns one generic error text on auth failure to prevent account enumeration.
 */
export async function verifyUserWithBackend(
  phoneNumber: string,
  firebaseIdToken: string,
): Promise<VerifyResponse> {
  if (USE_MOCK_BACKEND) {
    // Simulates server-issued token claims using the mock admin allowlist in api.mock.ts.
    return mockVerifyUserByPhone(phoneNumber);
  }

  let data: unknown;
  try {
    data = await postJson<unknown>('/users/verify', { token: firebaseIdToken }, firebaseIdToken);
  } catch (err) {
    if (err instanceof ApiError && (err.kind === 'unauthorized' || err.kind === 'validation')) {
      throw new ApiError(GENERIC_LOGIN_ERROR, err.kind, err.status);
    }
    throw err;
  }

  if (!data || typeof data !== 'object') {
    throw new ApiError(GENERIC_LOGIN_ERROR, 'server');
  }

  const record = data as Record<string, unknown>;
  if (record.signed_in === false || record.exists === false) {
    return { exists: false };
  }
  const userObj = record.user && typeof record.user === 'object' ? mapBackendUser(record.user as Record<string, unknown>) : null;
  if (userObj) {
    return { exists: true, user: userObj };
  }

  throw new ApiError(GENERIC_LOGIN_ERROR, 'server');
}

/**
 * Calls POST /users/signUp on the FastAPI backend.
 */
export async function registerUserWithBackend(
  payload: RegisterPayload,
  firebaseIdToken: string,
): Promise<RegisterResponse> {
  if (USE_MOCK_BACKEND) {
    // Server-simulated rule: self-signup ALWAYS creates a "farmer" account.
    // Officer and buyer roles are admin-provisioned only.
    const user = await mockRegisterDefaultFarmer({
      name: payload.name,
      phoneNumber: payload.phoneNumber,
      language: payload.language,
    });
    return { user };
  }

  let data: unknown;
  try {
    data = await postJson<unknown>(
      '/users/signUp',
      {
        name: payload.name,
        role: payload.role,
        language: normalizeFrontendLanguageToBackend(payload.language),
        id_token: firebaseIdToken,
      },
      firebaseIdToken,
    );
  } catch (err) {
    if (err instanceof ApiError && (err.kind === 'unauthorized' || err.kind === 'validation')) {
      throw new ApiError(GENERIC_LOGIN_ERROR, err.kind, err.status);
    }
    throw err;
  }

  if (!data || typeof data !== 'object') {
    throw new ApiError(GENERIC_LOGIN_ERROR, 'server');
  }

  const record = data as Record<string, unknown>;
  const mapped =
    record.user && typeof record.user === 'object'
      ? mapBackendUser(record.user as Record<string, unknown>)
      : mapBackendUser(record);
  if (mapped) {
    return { user: mapped };
  }

  throw new ApiError(GENERIC_LOGIN_ERROR, 'server');
}
