import type { Language } from '../data/cropData';
import type { BuyerBusinessType } from './roles';

export type UserRole = 'buyer' | 'farmer' | 'officer';

export interface AppUser {
  id: string;
  name: string;
  phoneNumber: string;
  role: UserRole;
  language: Language;
  district?: string;
  village?: string;
  businessName?: string;
  businessType?: BuyerBusinessType;
  serviceRadiusKm?: number;
}

export type VerifyResponse =
  | { exists: true; user: AppUser }
  | { exists: false };

export interface RegisterPayload {
  name: string;
  role: UserRole;
  language: Language;
  phoneNumber: string;
}

export interface RegisterResponse {
  user: AppUser;
}

export type AuthFlowStep =
  | 'loading'
  | 'phone'
  | 'otp'
  | 'verify-error'
  | 'register'
  | 'authenticated';

export interface RoleOption {
  id: UserRole;
  label: string;
  description: string;
  icon: string;
  landingLabel: string;
}

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'farmer',
    label: 'Farmer',
    description: 'Scan crops, view weather alerts & route residue',
    icon: 'agriculture',
    landingLabel: 'Home & Field Hub',
  },
  {
    id: 'buyer',
    label: 'Buyer',
    description: 'Source clean straw, biomass & compost residue',
    icon: 'storefront',
    landingLabel: 'Residue Market',
  },
  {
    id: 'officer',
    label: 'Officer',
    description: 'Monitor outbreaks & broadcast district advisories',
    icon: 'shield_person',
    landingLabel: 'Officer HQ',
  },
];
