import type { Language } from '../data/cropData';

export type Role = 'farmer' | 'officer' | 'buyer';

export type BuyerBusinessType =
  | 'biomass_plant'
  | 'paper_mill'
  | 'mushroom_grower'
  | 'cattle_feed'
  | 'compost_biogas';

export interface User {
  id: string;
  name: string;
  phoneNumber: string;
  role: Role;
  language: Language;
  /** Assigned district for farmers and officers (officers only see their district). */
  district: string;
  /** Village-level area (never exact plot coordinates). */
  village: string;
  /** Buyer-specific business metadata. */
  businessName?: string;
  businessType?: BuyerBusinessType;
  serviceRadiusKm?: number;
}

export type ResidueLotStatus = 'clean' | 'contaminated';

export interface ResidueLot {
  id: string;
  farmerId: string;
  farmerName: string;
  crop: string;
  quantityQuintals: number;
  status: ResidueLotStatus;
  village: string;
  district: string;
  distanceKm: number;
  availableFrom: string;
  notes?: string;
  createdAt: string;
}

export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'countered';

export interface Offer {
  id: string;
  lotId: string;
  buyerId: string;
  buyerName: string;
  buyerType: BuyerBusinessType;
  pricePerQuintal: number;
  quantityQuintals: number;
  pickupDate: string;
  distanceKm: number;
  message?: string;
  status: OfferStatus;
  counterPricePerQuintal?: number;
  counterNote?: string;
  updatedAt: string;
}

export type OutbreakSeverity = 'low' | 'medium' | 'high';
export type OutbreakStatus = 'active' | 'monitoring' | 'resolved';

export interface Outbreak {
  id: string;
  type: string;
  crop: string;
  severity: OutbreakSeverity;
  status: OutbreakStatus;
  /** Village-level location name — never exact farm coordinates. */
  village: string;
  district: string;
  /** Approximate village-center coordinates for district cluster map display. */
  approxLat: number;
  approxLng: number;
  notes: string;
  reportedBy: string;
  reportedAt: string;
  updatedAt: string;
}

export type SubsidyCategory = 'subsidy' | 'advisory' | 'action';
export type SubsidyStatus = 'published' | 'archived';

export interface Subsidy {
  id: string;
  title: string;
  description: string;
  category: SubsidyCategory;
  eligibility: string;
  deadline: string;
  district: string;
  block?: string;
  status: SubsidyStatus;
  postedBy: string;
  postedAt: string;
}

export interface ActivityItem {
  id: string;
  district: string;
  title: string;
  detail: string;
  timestamp: string;
  kind: 'outbreak' | 'subsidy' | 'offer' | 'lot';
}

export interface OfflineQueuedAction {
  id?: number;
  actionType: 'accept_offer' | 'decline_offer' | 'counter_offer';
  offerId: string;
  lotId: string;
  counterPrice?: number;
  counterNote?: string;
  queuedAt: string;
  synced: boolean;
}

export function isSafeProcessingBuyerType(type?: BuyerBusinessType): boolean {
  return type === 'compost_biogas';
}

export function getBuyerTypeLabel(type: BuyerBusinessType): string {
  switch (type) {
    case 'biomass_plant':
      return 'Biomass Plant';
    case 'paper_mill':
      return 'Paper Mill';
    case 'mushroom_grower':
      return 'Mushroom Grower';
    case 'cattle_feed':
      return 'Cattle Feed';
    case 'compost_biogas':
    default:
      return 'Compost / Biogas (Safe Processing)';
  }
}

export function getRoleHomeRoute(role: Role): '/farmer' | '/officer' | '/buyer' {
  switch (role) {
    case 'officer':
      return '/officer';
    case 'buyer':
      return '/buyer';
    case 'farmer':
    default:
      return '/farmer';
  }
}
