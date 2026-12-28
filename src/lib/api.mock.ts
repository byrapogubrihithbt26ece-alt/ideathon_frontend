import type {
  ActivityItem,
  BuyerBusinessType,
  Offer,
  Outbreak,
  OutbreakSeverity,
  OutbreakStatus,
  ResidueLot,
  Role,
  Subsidy,
  SubsidyCategory,
  User,
} from '../types/roles';
import { isSafeProcessingBuyerType } from '../types/roles';
import {
  buildOutbreaksCsv,
  filterLotsForBuyer,
  filterOffersForLot,
  filterOutbreaksByDistrict,
} from './roleRules';

/**
 * TYPED MOCK API LAYER
 * ---------------------------------------------------------------------------
 * All functions return Promises simulating FastAPI network latency and persist
 * state in localStorage so changes survive page reloads during frontend testing.
 *
 * To connect your real FastAPI backend later:
 * 1. Swap each function body with `fetch(`${API_BASE_URL}/...`, { headers: { Authorization: `Bearer ${idToken}` } })`.
 * 2. Remove the localStorage persistence helpers and seed data below.
 * 3. Enforce role claims and district authorization on the server — NEVER trust client checks alone.
 */

const MOCK_STORE_KEY = 'cropcycle_role_mock_store_v2';

const SIMULATED_DELAY_MS = 240;

function delay(ms = SIMULATED_DELAY_MS): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const VILLAGE_APPROX_CENTERS: Record<
  string,
  { district: string; lat: number; lng: number }
> = {
  'Nagri Parole': { district: 'Kathua', lat: 32.3912, lng: 75.5024 },
  Barnoti: { district: 'Kathua', lat: 32.3698, lng: 75.5418 },
  Hiranagar: { district: 'Kathua', lat: 32.451, lng: 75.2741 },
  Lakhanpur: { district: 'Kathua', lat: 32.3645, lng: 75.6055 },
  Vijaypur: { district: 'Samba', lat: 32.567, lng: 75.025 },
  'Samba Town': { district: 'Samba', lat: 32.556, lng: 75.115 },
};

// Seed: 3 Farmers, 2 Officers, 3 Buyers (admin-provisioned allowlist by phone number)
export const SEED_USERS: User[] = [
  // Farmers
  {
    id: 'farmer-1',
    name: 'Rajinder Kumar',
    phoneNumber: '+919876543210',
    role: 'farmer',
    language: 'hi',
    district: 'Kathua',
    village: 'Nagri Parole',
  },
  {
    id: 'farmer-2',
    name: 'Harbhajan Kaur',
    phoneNumber: '+919876543211',
    role: 'farmer',
    language: 'pa',
    district: 'Kathua',
    village: 'Barnoti',
  },
  {
    id: 'farmer-3',
    name: 'Mohinder Singh',
    phoneNumber: '+919876543212',
    role: 'farmer',
    language: 'doi',
    district: 'Kathua',
    village: 'Hiranagar',
  },
  // Officers (admin allowlist)
  {
    id: 'officer-1',
    name: 'Dr. Harpreet Singh',
    phoneNumber: '+919876543220',
    role: 'officer',
    language: 'en',
    district: 'Kathua',
    village: 'Kathua Block HQ',
  },
  {
    id: 'officer-2',
    name: 'Dr. Anjali Verma',
    phoneNumber: '+919876543221',
    role: 'officer',
    language: 'hi',
    district: 'Samba',
    village: 'Samba Block HQ',
  },
  // Buyers (admin allowlist)
  {
    id: 'buyer-1',
    name: 'Rakesh Malhotra',
    phoneNumber: '+919876543230',
    role: 'buyer',
    language: 'en',
    district: 'Kathua',
    village: 'Nagri Parole',
    businessName: 'Kathua BioPower Plant',
    businessType: 'compost_biogas',
    serviceRadiusKm: 40,
  },
  {
    id: 'buyer-2',
    name: 'Sunita Sharma',
    phoneNumber: '+919876543231',
    role: 'buyer',
    language: 'hi',
    district: 'Kathua',
    village: 'Hiranagar',
    businessName: 'Basohli Compost Hub',
    businessType: 'compost_biogas',
    serviceRadiusKm: 35,
  },
  {
    id: 'buyer-3',
    name: 'Gurmeet Bedi',
    phoneNumber: '+919876543232',
    role: 'buyer',
    language: 'pa',
    district: 'Kathua',
    village: 'Lakhanpur',
    businessName: 'Ravi Agro Paper Mill',
    businessType: 'paper_mill',
    serviceRadiusKm: 60,
  },
];

// Exported allowlist summary for reference/testing
export const MOCK_ALLOWLIST_PHONES: ReadonlyArray<{
  phoneNumber: string;
  role: Role;
  label: string;
}> = SEED_USERS.map((u) => ({
  phoneNumber: u.phoneNumber,
  role: u.role,
  label:
    u.role === 'buyer'
      ? `${u.businessName} (${u.businessType === 'compost_biogas' ? 'Safe Processing' : 'Clean Only'})`
      : `${u.name} (${u.district})`,
}));

// Seed: 8 Residue lots (mix of clean & contaminated, village-level locations only)
const SEED_LOTS: ResidueLot[] = [
  {
    id: 'lot-1',
    farmerId: 'farmer-1',
    farmerName: 'Rajinder Kumar',
    crop: 'Maize',
    quantityQuintals: 24,
    status: 'contaminated',
    village: 'Nagri Parole',
    district: 'Kathua',
    distanceKm: 3.2,
    availableFrom: '2026-12-26',
    notes: 'Fall Armyworm observed in northern border rows; keep out of fodder.',
    createdAt: '2026-12-22',
  },
  {
    id: 'lot-2',
    farmerId: 'farmer-1',
    farmerName: 'Rajinder Kumar',
    crop: 'Wheat',
    quantityQuintals: 38,
    status: 'clean',
    village: 'Nagri Parole',
    district: 'Kathua',
    distanceKm: 4.0,
    availableFrom: '2026-12-27',
    notes: 'Baled dry wheat straw, pesticide-free.',
    createdAt: '2026-12-21',
  },
  {
    id: 'lot-3',
    farmerId: 'farmer-2',
    farmerName: 'Harbhajan Kaur',
    crop: 'Paddy',
    quantityQuintals: 45,
    status: 'clean',
    village: 'Barnoti',
    district: 'Kathua',
    distanceKm: 5.8,
    availableFrom: '2026-12-28',
    notes: 'Low moisture, ready for paper mill or mushroom substrate.',
    createdAt: '2026-12-21',
  },
  {
    id: 'lot-4',
    farmerId: 'farmer-2',
    farmerName: 'Harbhajan Kaur',
    crop: 'Maize',
    quantityQuintals: 18,
    status: 'contaminated',
    village: 'Barnoti',
    district: 'Kathua',
    distanceKm: 6.1,
    availableFrom: '2026-12-26',
    notes: 'Mixed Parthenium weed contamination — biogas/compost only.',
    createdAt: '2026-12-20',
  },
  {
    id: 'lot-5',
    farmerId: 'farmer-3',
    farmerName: 'Mohinder Singh',
    crop: 'Wheat',
    quantityQuintals: 52,
    status: 'clean',
    village: 'Hiranagar',
    district: 'Kathua',
    distanceKm: 11.4,
    availableFrom: '2026-12-29',
    notes: 'Verified clean harvest lot, stacked under shed.',
    createdAt: '2026-12-19',
  },
  {
    id: 'lot-6',
    farmerId: 'farmer-3',
    farmerName: 'Mohinder Singh',
    crop: 'Paddy',
    quantityQuintals: 30,
    status: 'contaminated',
    village: 'Hiranagar',
    district: 'Kathua',
    distanceKm: 12.2,
    availableFrom: '2026-12-28',
    notes: 'Leaf blight spray applied 4 days ago; divert to composting.',
    createdAt: '2026-12-18',
  },
  {
    id: 'lot-7',
    farmerId: 'farmer-1',
    farmerName: 'Rajinder Kumar',
    crop: 'Paddy',
    quantityQuintals: 28,
    status: 'clean',
    village: 'Lakhanpur',
    district: 'Kathua',
    distanceKm: 8.5,
    availableFrom: '2026-12-30',
    notes: 'Clean straw close to Lakhanpur weighing hub.',
    createdAt: '2026-12-18',
  },
  {
    id: 'lot-8',
    farmerId: 'farmer-2',
    farmerName: 'Harbhajan Kaur',
    crop: 'Wheat',
    quantityQuintals: 22,
    status: 'clean',
    village: 'Barnoti',
    district: 'Kathua',
    distanceKm: 7.0,
    availableFrom: '2026-12-31',
    notes: 'Dry wheat chaff packed in 50 kg sacks.',
    createdAt: '2026-12-17',
  },
];

// Seed: 10 Offers (strictly keeping contaminated lots with safe-processing compost_biogas buyers only)
const SEED_OFFERS: Offer[] = [
  {
    id: 'off-1',
    lotId: 'lot-1',
    buyerId: 'buyer-1',
    buyerName: 'Kathua BioPower Plant',
    buyerType: 'compost_biogas',
    pricePerQuintal: 340,
    quantityQuintals: 24,
    pickupDate: '2026-12-27',
    distanceKm: 3.2,
    message: 'Safe biogas digester pickup with covered trolley.',
    status: 'pending',
    updatedAt: '2026-12-23',
  },
  {
    id: 'off-2',
    lotId: 'lot-1',
    buyerId: 'buyer-2',
    buyerName: 'Basohli Compost Hub',
    buyerType: 'compost_biogas',
    pricePerQuintal: 290,
    quantityQuintals: 24,
    pickupDate: '2026-12-28',
    distanceKm: 5.4,
    message: 'Thermal composting intake available this week.',
    status: 'pending',
    updatedAt: '2026-12-23',
  },
  {
    id: 'off-3',
    lotId: 'lot-2',
    buyerId: 'buyer-3',
    buyerName: 'Ravi Agro Paper Mill',
    buyerType: 'paper_mill',
    pricePerQuintal: 420,
    quantityQuintals: 38,
    pickupDate: '2026-12-29',
    distanceKm: 6.8,
    message: 'Premium rate for moisture under 12%.',
    status: 'countered',
    counterPricePerQuintal: 445,
    counterNote: 'Straw is baled and shed-dried.',
    updatedAt: '2026-12-23',
  },
  {
    id: 'off-4',
    lotId: 'lot-2',
    buyerId: 'buyer-1',
    buyerName: 'Kathua BioPower Plant',
    buyerType: 'compost_biogas',
    pricePerQuintal: 360,
    quantityQuintals: 38,
    pickupDate: '2026-12-28',
    distanceKm: 3.2,
    message: 'Same-day tractor loader available.',
    status: 'pending',
    updatedAt: '2026-12-22',
  },
  {
    id: 'off-5',
    lotId: 'lot-3',
    buyerId: 'buyer-3',
    buyerName: 'Ravi Agro Paper Mill',
    buyerType: 'paper_mill',
    pricePerQuintal: 410,
    quantityQuintals: 45,
    pickupDate: '2026-12-30',
    distanceKm: 7.4,
    message: 'Direct weighbridge payment within 24 hours.',
    status: 'accepted',
    updatedAt: '2026-12-22',
  },
  {
    id: 'off-6',
    lotId: 'lot-4',
    buyerId: 'buyer-2',
    buyerName: 'Basohli Compost Hub',
    buyerType: 'compost_biogas',
    pricePerQuintal: 270,
    quantityQuintals: 18,
    pickupDate: '2026-12-27',
    distanceKm: 6.1,
    message: 'Approved for Parthenium-safe thermal composting.',
    status: 'pending',
    updatedAt: '2026-12-22',
  },
  {
    id: 'off-7',
    lotId: 'lot-5',
    buyerId: 'buyer-3',
    buyerName: 'Ravi Agro Paper Mill',
    buyerType: 'paper_mill',
    pricePerQuintal: 430,
    quantityQuintals: 52,
    pickupDate: '2026-12-30',
    distanceKm: 11.4,
    message: 'Bulk clean wheat straw contract rate.',
    status: 'pending',
    updatedAt: '2026-12-21',
  },
  {
    id: 'off-8',
    lotId: 'lot-6',
    buyerId: 'buyer-1',
    buyerName: 'Kathua BioPower Plant',
    buyerType: 'compost_biogas',
    pricePerQuintal: 315,
    quantityQuintals: 30,
    pickupDate: '2026-12-29',
    distanceKm: 12.2,
    message: 'Safe feedstock for anaerobic biogas unit.',
    status: 'accepted',
    updatedAt: '2026-12-21',
  },
  {
    id: 'off-9',
    lotId: 'lot-7',
    buyerId: 'buyer-3',
    buyerName: 'Ravi Agro Paper Mill',
    buyerType: 'paper_mill',
    pricePerQuintal: 395,
    quantityQuintals: 28,
    pickupDate: '2026-12-31',
    distanceKm: 8.5,
    message: 'Easy pickup near Lakhanpur depot.',
    status: 'declined',
    updatedAt: '2026-12-20',
  },
  {
    id: 'off-10',
    lotId: 'lot-8',
    buyerId: 'buyer-2',
    buyerName: 'Basohli Compost Hub',
    buyerType: 'compost_biogas',
    pricePerQuintal: 305,
    quantityQuintals: 22,
    pickupDate: '2027-01-02',
    distanceKm: 7.0,
    message: 'Interested in weekly clean chaff supply.',
    status: 'countered',
    counterPricePerQuintal: 330,
    counterNote: 'Packed in fresh 50 kg bags.',
    updatedAt: '2026-12-23',
  },
];

// Seed: 5 Outbreaks (Kathua & Samba, village-level approx coordinates only)
const SEED_OUTBREAKS: Outbreak[] = [
  {
    id: 'ob-1',
    type: 'Fall Armyworm',
    crop: 'Maize',
    severity: 'high',
    status: 'active',
    village: 'Nagri Parole',
    district: 'Kathua',
    approxLat: 32.3912,
    approxLng: 75.5024,
    notes: 'Cluster spotted across 11 plots near canal belt; morning neem oil spray advised.',
    reportedBy: 'Dr. Harpreet Singh',
    reportedAt: '2026-12-22',
    updatedAt: '2026-12-23',
  },
  {
    id: 'ob-2',
    type: 'Parthenium Weed',
    crop: 'Maize / Paddy',
    severity: 'medium',
    status: 'monitoring',
    village: 'Barnoti',
    district: 'Kathua',
    approxLat: 32.3698,
    approxLng: 75.5418,
    notes: 'Wind corridor spread near roadside bunds. Clearing drive scheduled.',
    reportedBy: 'Dr. Harpreet Singh',
    reportedAt: '2026-12-20',
    updatedAt: '2026-12-22',
  },
  {
    id: 'ob-3',
    type: 'Leaf Blight',
    crop: 'Paddy',
    severity: 'low',
    status: 'resolved',
    village: 'Hiranagar',
    district: 'Kathua',
    approxLat: 32.451,
    approxLng: 75.2741,
    notes: 'Contained after KVK advisory and safe residue routing to biogas.',
    reportedBy: 'Dr. Harpreet Singh',
    reportedAt: '2026-12-15',
    updatedAt: '2026-12-19',
  },
  {
    id: 'ob-4',
    type: 'Yellow Rust',
    crop: 'Wheat',
    severity: 'high',
    status: 'active',
    village: 'Vijaypur',
    district: 'Samba',
    approxLat: 32.567,
    approxLng: 75.025,
    notes: 'High humidity triggered early stripe rust symptoms in low-lying fields.',
    reportedBy: 'Dr. Anjali Verma',
    reportedAt: '2026-12-21',
    updatedAt: '2026-12-23',
  },
  {
    id: 'ob-5',
    type: 'Stem Borer',
    crop: 'Paddy',
    severity: 'medium',
    status: 'monitoring',
    village: 'Samba Town',
    district: 'Samba',
    approxLat: 32.556,
    approxLng: 75.115,
    notes: 'Trap counts rising slightly; weekly monitoring active.',
    reportedBy: 'Dr. Anjali Verma',
    reportedAt: '2026-12-19',
    updatedAt: '2026-12-21',
  },
];

// Seed: 4 Officer Advisories (visible to all farmers, buyers, and officers)
const SEED_SUBSIDIES: Subsidy[] = [
  {
    id: 'adv-1',
    title: 'Fall Armyworm Morning Spray Advisory',
    description: 'Inspect maize leaf whorls before 9 AM and apply neem-based bio-spray. Do not use infected stover as cattle fodder.',
    category: 'advisory',
    eligibility: 'All farmers, buyers & officers',
    deadline: '2027-01-10',
    district: 'Kathua',
    block: 'All districts',
    status: 'published',
    postedBy: 'Dr. Harpreet Singh',
    postedAt: '2026-12-22',
  },
  {
    id: 'adv-2',
    title: 'Contaminated Residue Safe Handling Advisory',
    description: 'Route pest-affected or freshly sprayed crop residue strictly to authorized compost and biogas units. Never mix with clean straw or cattle fodder.',
    category: 'advisory',
    eligibility: 'All farmers, buyers & officers',
    deadline: '2027-01-31',
    district: 'Kathua',
    block: 'All districts',
    status: 'published',
    postedBy: 'Dr. Harpreet Singh',
    postedAt: '2026-12-20',
  },
  {
    id: 'adv-3',
    title: 'Paddy Stubble Moisture & Storage Advisory',
    description: 'Keep clean wheat and paddy bales covered under dry sheds ahead of forecast wind and drizzle to preserve buyer grade quality.',
    category: 'advisory',
    eligibility: 'All farmers, buyers & officers',
    deadline: '2027-01-15',
    district: 'Kathua',
    block: 'All districts',
    status: 'published',
    postedBy: 'Dr. Harpreet Singh',
    postedAt: '2026-12-18',
  },
  {
    id: 'adv-4',
    title: 'Yellow Rust Regional Watch Advisory',
    description: 'Monitor wheat leaves for yellow stripe pustules after humid mornings and report village clusters promptly to your local officer.',
    category: 'advisory',
    eligibility: 'All farmers, buyers & officers',
    deadline: '2027-02-15',
    district: 'Samba',
    block: 'All districts',
    status: 'published',
    postedBy: 'Dr. Anjali Verma',
    postedAt: '2026-12-19',
  },
];

interface MockStore {
  users: User[];
  lots: ResidueLot[];
  offers: Offer[];
  outbreaks: Outbreak[];
  subsidies: Subsidy[];
  activity: ActivityItem[];
}

function createInitialStore(): MockStore {
  return {
    users: SEED_USERS.map((u) => ({ ...u })),
    lots: SEED_LOTS.map((l) => ({ ...l })),
    offers: SEED_OFFERS.map((o) => ({ ...o })),
    outbreaks: SEED_OUTBREAKS.map((o) => ({ ...o })),
    subsidies: SEED_SUBSIDIES.map((s) => ({ ...s })),
    activity: [
      {
        id: 'act-1',
        district: 'Kathua',
        title: 'High-severity Fall Armyworm alert marked',
        detail: 'Nagri Parole · Maize cluster',
        timestamp: '2026-12-23',
        kind: 'outbreak',
      },
      {
        id: 'act-2',
        district: 'Kathua',
        title: 'Offer accepted for Barnoti Paddy lot',
        detail: 'Ravi Agro Paper Mill · ₹410/qtl (45 qtl)',
        timestamp: '2026-12-22',
        kind: 'offer',
      },
      {
        id: 'act-3',
        district: 'Kathua',
        title: 'Advisory published: Morning Spray Window',
        detail: 'Nagri Parole maize growers',
        timestamp: '2026-12-22',
        kind: 'subsidy',
      },
      {
        id: 'act-4',
        district: 'Samba',
        title: 'Yellow Rust outbreak reported',
        detail: 'Vijaypur · Wheat fields',
        timestamp: '2026-12-21',
        kind: 'outbreak',
      },
    ],
  };
}

function loadStore(): MockStore {
  if (typeof window === 'undefined') return createInitialStore();
  try {
    const raw = window.localStorage.getItem(MOCK_STORE_KEY);
    if (!raw) return createInitialStore();
    return JSON.parse(raw) as MockStore;
  } catch {
    return createInitialStore();
  }
}

function saveStore(store: MockStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function pushActivity(
  store: MockStore,
  item: Omit<ActivityItem, 'id' | 'timestamp'>,
): void {
  store.activity.unshift({
    ...item,
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString().slice(0, 10),
  });
  store.activity = store.activity.slice(0, 20);
}

// ============================================================================
// AUTH & PROFILE ENDPOINTS
// TODO: Replace with FastAPI GET/POST /api/auth/* using Bearer ID token
// ============================================================================

export async function mockVerifyUserByPhone(
  phoneNumber: string,
): Promise<{ exists: true; user: User } | { exists: false }> {
  await delay();
  const store = loadStore();
  const found = store.users.find((u) => u.phoneNumber === phoneNumber);
  if (found) {
    return { exists: true, user: found };
  }
  return { exists: false };
}

/**
 * Self-signup ALWAYS creates a "farmer" account.
 * Officers and buyers are provisioned by an admin (simulated via SEED_USERS allowlist).
 */
export async function mockRegisterDefaultFarmer(input: {
  name: string;
  phoneNumber: string;
  language: User['language'];
  role?: Role;
  village?: string;
  district?: string;
}): Promise<User> {
  await delay();
  const store = loadStore();
  const existing = store.users.find((u) => u.phoneNumber === input.phoneNumber);
  if (existing) return existing;

  const chosenRole: Role = input.role || 'farmer';
  const newUser: User = {
    id: `${chosenRole}-${Date.now()}`,
    name: input.name.trim(),
    phoneNumber: input.phoneNumber,
    role: chosenRole,
    language: input.language,
    district: input.district || 'Kathua',
    village: input.village || 'Nagri Parole',
  };
  store.users.push(newUser);
  saveStore(store);
  return newUser;
}

// ============================================================================
// FARMER ENDPOINTS
// TODO: Replace with FastAPI /api/farmer/*
// ============================================================================

export async function mockListResidueLotsForFarmer(farmerId: string): Promise<ResidueLot[]> {
  await delay();
  const store = loadStore();
  return store.lots.filter((l) => l.farmerId === farmerId);
}

export async function mockListOffersForFarmer(farmerId: string): Promise<Offer[]> {
  await delay();
  const store = loadStore();
  const farmerLots = new Map(
    store.lots.filter((l) => l.farmerId === farmerId).map((l) => [l.id, l]),
  );
  const visible: Offer[] = [];
  for (const lot of farmerLots.values()) {
    const lotOffers = store.offers.filter((o) => o.lotId === lot.id);
    visible.push(...filterOffersForLot(lot, lotOffers));
  }
  return visible;
}

export async function mockRespondToOffer(input: {
  offerId: string;
  action: 'accept' | 'decline' | 'counter';
  counterPricePerQuintal?: number;
  counterNote?: string;
}): Promise<Offer> {
  await delay();
  const store = loadStore();
  const idx = store.offers.findIndex((o) => o.id === input.offerId);
  if (idx === -1) {
    throw new Error('Offer not found.');
  }
  const offer = store.offers[idx];
  const lot = store.lots.find((l) => l.id === offer.lotId);
  if (lot && lot.status === 'contaminated' && !isSafeProcessingBuyerType(offer.buyerType)) {
    throw new Error('Blocked: contaminated lots can only be accepted by safe-processing buyers.');
  }

  const nextStatus =
    input.action === 'accept'
      ? 'accepted'
      : input.action === 'decline'
        ? 'declined'
        : 'countered';

  const updated: Offer = {
    ...offer,
    status: nextStatus,
    counterPricePerQuintal:
      input.action === 'counter' ? input.counterPricePerQuintal : offer.counterPricePerQuintal,
    counterNote: input.action === 'counter' ? input.counterNote : offer.counterNote,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.offers[idx] = updated;

  if (lot) {
    pushActivity(store, {
      district: lot.district,
      title: `Offer ${nextStatus} for ${lot.village} ${lot.crop} lot`,
      detail: `${offer.buyerName} · ₹${updated.counterPricePerQuintal ?? updated.pricePerQuintal}/qtl`,
      kind: 'offer',
    });
  }
  saveStore(store);
  return updated;
}

export async function mockListAlertsForFarmer(
  district: string,
  village: string,
): Promise<Outbreak[]> {
  await delay();
  const store = loadStore();
  const districtOutbreaks = filterOutbreaksByDistrict(store.outbreaks, district);
  // Prioritize the farmer's own village first, then district alerts
  return [...districtOutbreaks].sort((a, b) => {
    const aMatch = a.village.toLowerCase() === village.toLowerCase() ? 0 : 1;
    const bMatch = b.village.toLowerCase() === village.toLowerCase() ? 0 : 1;
    return aMatch - bMatch;
  });
}

/**
 * Returns ALL published officer advisories across ALL districts.
 * Advisories are strictly visible to all roles (farmers, buyers, officers).
 */
export async function mockListPublishedAdvisories(): Promise<Subsidy[]> {
  await delay(120);
  const store = loadStore();
  return store.subsidies.filter((s) => s.status === 'published');
}

export async function mockListSubsidiesForFarmer(_district: string): Promise<Subsidy[]> {
  await delay();
  const store = loadStore();
  return store.subsidies.filter((s) => s.status === 'published');
}

// ============================================================================
// BUYER ENDPOINTS
// TODO: Replace with FastAPI /api/buyer/*
// ============================================================================

export async function mockListMarketplaceLots(buyer: User): Promise<ResidueLot[]> {
  await delay();
  const store = loadStore();
  return filterLotsForBuyer(store.lots, buyer.businessType);
}

export async function mockListOffersForBuyer(buyerId: string): Promise<Offer[]> {
  await delay();
  const store = loadStore();
  return store.offers.filter((o) => o.buyerId === buyerId);
}

export async function mockSubmitBuyerOffer(input: {
  buyer: User;
  lotId: string;
  pricePerQuintal: number;
  quantityQuintals: number;
  pickupDate: string;
  message?: string;
}): Promise<Offer> {
  await delay();
  const store = loadStore();
  const lot = store.lots.find((l) => l.id === input.lotId);
  if (!lot) throw new Error('Residue lot not found.');

  if (
    lot.status === 'contaminated' &&
    !isSafeProcessingBuyerType(input.buyer.businessType)
  ) {
    throw new Error(
      'Contaminated lots can only receive offers from safe-processing (compost / biogas) buyers.',
    );
  }

  const offer: Offer = {
    id: `off-${Date.now()}`,
    lotId: lot.id,
    buyerId: input.buyer.id,
    buyerName: input.buyer.businessName || input.buyer.name,
    buyerType: input.buyer.businessType || 'biomass_plant',
    pricePerQuintal: input.pricePerQuintal,
    quantityQuintals: input.quantityQuintals,
    pickupDate: input.pickupDate,
    distanceKm: lot.distanceKm,
    message: input.message?.trim() || undefined,
    status: 'pending',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.offers.unshift(offer);
  pushActivity(store, {
    district: lot.district,
    title: `New offer pitched for ${lot.village} ${lot.crop} lot`,
    detail: `${offer.buyerName} · ₹${offer.pricePerQuintal}/qtl (${offer.quantityQuintals} qtl)`,
    kind: 'offer',
  });
  saveStore(store);
  return offer;
}

export async function mockBuyerRespondToCounter(input: {
  offerId: string;
  decision: 'accept' | 'decline' | 'revise';
  revisedPricePerQuintal?: number;
}): Promise<Offer> {
  await delay();
  const store = loadStore();
  const idx = store.offers.findIndex((o) => o.id === input.offerId);
  if (idx === -1) throw new Error('Offer not found.');
  const existing = store.offers[idx];

  const updated: Offer = {
    ...existing,
    pricePerQuintal:
      input.decision === 'accept' && existing.counterPricePerQuintal
        ? existing.counterPricePerQuintal
        : input.decision === 'revise' && input.revisedPricePerQuintal
          ? input.revisedPricePerQuintal
          : existing.pricePerQuintal,
    status:
      input.decision === 'accept'
        ? 'accepted'
        : input.decision === 'decline'
          ? 'declined'
          : 'pending',
    counterPricePerQuintal:
      input.decision === 'revise' ? undefined : existing.counterPricePerQuintal,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.offers[idx] = updated;
  saveStore(store);
  return updated;
}

export async function mockUpdateBuyerProfile(input: {
  buyerId: string;
  businessName: string;
  businessType: BuyerBusinessType;
  serviceRadiusKm: number;
}): Promise<User> {
  await delay();
  const store = loadStore();
  const idx = store.users.findIndex((u) => u.id === input.buyerId);
  if (idx === -1) throw new Error('Buyer account not found.');
  const updated: User = {
    ...store.users[idx],
    businessName: input.businessName.trim(),
    businessType: input.businessType,
    serviceRadiusKm: input.serviceRadiusKm,
  };
  store.users[idx] = updated;
  saveStore(store);
  return updated;
}

// ============================================================================
// OFFICER ENDPOINTS (STRICTLY SCOPED TO ASSIGNED DISTRICT)
// TODO: Replace with FastAPI /api/officer/* enforcing district claim on server
// ============================================================================

export async function mockListOutbreaksForDistrict(district: string): Promise<Outbreak[]> {
  await delay();
  const store = loadStore();
  return filterOutbreaksByDistrict(store.outbreaks, district);
}

export async function mockCreateOutbreak(input: {
  district: string;
  reportedBy: string;
  type: string;
  crop: string;
  severity: OutbreakSeverity;
  village: string;
  notes: string;
}): Promise<Outbreak> {
  await delay();
  const store = loadStore();
  const approx =
    VILLAGE_APPROX_CENTERS[input.village] ?? {
      district: input.district,
      lat: input.district === 'Samba' ? 32.56 : 32.39,
      lng: input.district === 'Samba' ? 75.08 : 75.51,
    };

  const today = new Date().toISOString().slice(0, 10);
  const created: Outbreak = {
    id: `ob-${Date.now()}`,
    type: input.type.trim(),
    crop: input.crop.trim(),
    severity: input.severity,
    status: 'active',
    village: input.village.trim(),
    district: input.district,
    approxLat: approx.lat,
    approxLng: approx.lng,
    notes: input.notes.trim(),
    reportedBy: input.reportedBy,
    reportedAt: today,
    updatedAt: today,
  };
  store.outbreaks.unshift(created);
  pushActivity(store, {
    district: input.district,
    title: `${created.severity.toUpperCase()} outbreak marked: ${created.type}`,
    detail: `${created.village} · ${created.crop}`,
    kind: 'outbreak',
  });
  saveStore(store);
  return created;
}

export async function mockUpdateOutbreak(input: {
  id: string;
  district: string;
  type: string;
  crop: string;
  severity: OutbreakSeverity;
  village: string;
  notes: string;
  status: OutbreakStatus;
}): Promise<Outbreak> {
  await delay();
  const store = loadStore();
  const idx = store.outbreaks.findIndex(
    (o) => o.id === input.id && o.district === input.district,
  );
  if (idx === -1) throw new Error('Outbreak record not found in your assigned district.');
  const approx = VILLAGE_APPROX_CENTERS[input.village];
  const updated: Outbreak = {
    ...store.outbreaks[idx],
    type: input.type.trim(),
    crop: input.crop.trim(),
    severity: input.severity,
    village: input.village.trim(),
    notes: input.notes.trim(),
    status: input.status,
    approxLat: approx ? approx.lat : store.outbreaks[idx].approxLat,
    approxLng: approx ? approx.lng : store.outbreaks[idx].approxLng,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.outbreaks[idx] = updated;
  saveStore(store);
  return updated;
}

export async function mockResolveOutbreak(id: string, district: string): Promise<Outbreak> {
  await delay();
  const store = loadStore();
  const idx = store.outbreaks.findIndex((o) => o.id === id && o.district === district);
  if (idx === -1) throw new Error('Outbreak record not found in your assigned district.');
  const updated: Outbreak = {
    ...store.outbreaks[idx],
    status: 'resolved',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  store.outbreaks[idx] = updated;
  pushActivity(store, {
    district,
    title: `Outbreak resolved: ${updated.type}`,
    detail: `${updated.village} · ${updated.crop}`,
    kind: 'outbreak',
  });
  saveStore(store);
  return updated;
}

export async function mockListSubsidiesForDistrict(_district: string): Promise<Subsidy[]> {
  await delay();
  const store = loadStore();
  // Advisories are visible to all users regardless of district.
  return [...store.subsidies];
}

export async function mockCreateSubsidy(input: {
  district: string;
  postedBy: string;
  title: string;
  description: string;
  category: SubsidyCategory;
  eligibility: string;
  deadline: string;
  block?: string;
}): Promise<Subsidy> {
  await delay();
  const store = loadStore();
  const created: Subsidy = {
    id: `adv-${Date.now()}`,
    title: input.title.trim(),
    description: input.description.trim(),
    category: 'advisory',
    eligibility: input.eligibility.trim() || 'All farmers, buyers & officers',
    deadline: input.deadline,
    district: input.district,
    block: input.block?.trim() || 'All districts',
    status: 'published',
    postedBy: input.postedBy,
    postedAt: new Date().toISOString().slice(0, 10),
  };
  store.subsidies.unshift(created);
  pushActivity(store, {
    district: input.district,
    title: `Published advisory: ${created.title}`,
    detail: created.block || 'Visible to all',
    kind: 'subsidy',
  });
  saveStore(store);
  return created;
}

export async function mockUpdateSubsidy(input: {
  id: string;
  district: string;
  title: string;
  description: string;
  category: SubsidyCategory;
  eligibility: string;
  deadline: string;
  block?: string;
}): Promise<Subsidy> {
  await delay();
  const store = loadStore();
  const idx = store.subsidies.findIndex(
    (s) => s.id === input.id && s.district === input.district,
  );
  if (idx === -1) throw new Error('Advisory not found in your assigned district.');
  const updated: Subsidy = {
    ...store.subsidies[idx],
    title: input.title.trim(),
    description: input.description.trim(),
    category: 'advisory',
    eligibility: input.eligibility.trim() || 'All farmers, buyers & officers',
    deadline: input.deadline,
    block: input.block?.trim() || 'All districts',
  };
  store.subsidies[idx] = updated;
  saveStore(store);
  return updated;
}

export async function mockArchiveSubsidy(id: string, district: string): Promise<Subsidy> {
  await delay();
  const store = loadStore();
  const idx = store.subsidies.findIndex((s) => s.id === id && s.district === district);
  if (idx === -1) throw new Error('Advisory not found in your assigned district.');
  const updated: Subsidy = {
    ...store.subsidies[idx],
    status: 'archived',
  };
  store.subsidies[idx] = updated;
  saveStore(store);
  return updated;
}

export async function mockGetOfficerHqData(district: string): Promise<{
  countsByStatus: { active: number; monitoring: number; resolved: number };
  supplyByStatus: Array<{ name: string; quintals: number }>;
  supplyByVillage: Array<{ village: string; clean: number; contaminated: number }>;
  activity: ActivityItem[];
  outbreaks: Outbreak[];
}> {
  await delay();
  const store = loadStore();
  const districtOutbreaks = filterOutbreaksByDistrict(store.outbreaks, district);
  const districtLots = store.lots.filter(
    (l) => l.district.toLowerCase() === district.toLowerCase(),
  );

  const countsByStatus = {
    active: districtOutbreaks.filter((o) => o.status === 'active').length,
    monitoring: districtOutbreaks.filter((o) => o.status === 'monitoring').length,
    resolved: districtOutbreaks.filter((o) => o.status === 'resolved').length,
  };

  const cleanTotal = districtLots
    .filter((l) => l.status === 'clean')
    .reduce((sum, l) => sum + l.quantityQuintals, 0);
  const contaminatedTotal = districtLots
    .filter((l) => l.status === 'contaminated')
    .reduce((sum, l) => sum + l.quantityQuintals, 0);

  const byVillageMap = new Map<string, { village: string; clean: number; contaminated: number }>();
  for (const lot of districtLots) {
    const entry = byVillageMap.get(lot.village) ?? {
      village: lot.village,
      clean: 0,
      contaminated: 0,
    };
    if (lot.status === 'clean') {
      entry.clean += lot.quantityQuintals;
    } else {
      entry.contaminated += lot.quantityQuintals;
    }
    byVillageMap.set(lot.village, entry);
  }

  return {
    countsByStatus,
    supplyByStatus: [
      { name: 'Clean', quintals: cleanTotal },
      { name: 'Contaminated', quintals: contaminatedTotal },
    ],
    supplyByVillage: Array.from(byVillageMap.values()),
    activity: store.activity.filter(
      (a) => a.district.toLowerCase() === district.toLowerCase(),
    ),
    outbreaks: districtOutbreaks,
  };
}

export function exportOutbreaksCsv(outbreaks: readonly Outbreak[], district: string): void {
  const csv = buildOutbreaksCsv(outbreaks);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `outbreaks-${district.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
