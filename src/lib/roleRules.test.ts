import test from 'node:test';
import assert from 'node:assert/strict';
import type { Offer, Outbreak, ResidueLot, Subsidy } from '../types/roles';
import {
  buildOutbreaksCsv,
  filterLotsForBuyer,
  filterOffersForLot,
  filterOutbreaksByDistrict,
  filterSubsidiesByDistrict,
  validateBuyerOfferInput,
} from './roleRules';

const sampleLots: ResidueLot[] = [
  {
    id: 'l1',
    farmerId: 'f1',
    farmerName: 'Rajinder',
    crop: 'Wheat',
    quantityQuintals: 20,
    status: 'clean',
    village: 'Nagri Parole',
    district: 'Kathua',
    distanceKm: 3,
    availableFrom: '2026-12-26',
    createdAt: '2026-12-22',
  },
  {
    id: 'l2',
    farmerId: 'f1',
    farmerName: 'Rajinder',
    crop: 'Maize',
    quantityQuintals: 15,
    status: 'contaminated',
    village: 'Nagri Parole',
    district: 'Kathua',
    distanceKm: 3,
    availableFrom: '2026-12-26',
    createdAt: '2026-12-22',
  },
];

const sampleOffers: Offer[] = [
  {
    id: 'o1',
    lotId: 'l2',
    buyerId: 'b1',
    buyerName: 'BioPower',
    buyerType: 'compost_biogas',
    pricePerQuintal: 320,
    quantityQuintals: 15,
    pickupDate: '2026-12-27',
    distanceKm: 3,
    status: 'pending',
    updatedAt: '2026-12-23',
  },
  {
    id: 'o2',
    lotId: 'l2',
    buyerId: 'b2',
    buyerName: 'PaperMill',
    buyerType: 'paper_mill',
    pricePerQuintal: 400,
    quantityQuintals: 15,
    pickupDate: '2026-12-27',
    distanceKm: 5,
    status: 'pending',
    updatedAt: '2026-12-23',
  },
];

test('filterLotsForBuyer hides contaminated lots from clean-only buyers', () => {
  assert.equal(filterLotsForBuyer(sampleLots, 'paper_mill').length, 1);
  assert.equal(filterLotsForBuyer(sampleLots, 'cattle_feed').length, 1);
  assert.equal(filterLotsForBuyer(sampleLots, 'compost_biogas').length, 2);
});

test('filterOffersForLot hides non-safe-processing offers on contaminated lots', () => {
  const filtered = filterOffersForLot(sampleLots[1], sampleOffers);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].buyerType, 'compost_biogas');
  assert.equal(filterOffersForLot(sampleLots[0], sampleOffers).length, 2);
});

test('district filters isolate outbreaks and subsidies per assigned officer district', () => {
  const outbreaks: Outbreak[] = [
    {
      id: '1',
      type: 'Fall Armyworm',
      crop: 'Maize',
      severity: 'high',
      status: 'active',
      village: 'Nagri Parole',
      district: 'Kathua',
      approxLat: 32.39,
      approxLng: 75.5,
      notes: 'Note',
      reportedBy: 'Officer A',
      reportedAt: '2026-12-22',
      updatedAt: '2026-12-22',
    },
    {
      id: '2',
      type: 'Yellow Rust',
      crop: 'Wheat',
      severity: 'high',
      status: 'active',
      village: 'Vijaypur',
      district: 'Samba',
      approxLat: 32.56,
      approxLng: 75.02,
      notes: 'Note',
      reportedBy: 'Officer B',
      reportedAt: '2026-12-22',
      updatedAt: '2026-12-22',
    },
  ];
  const subsidies: Subsidy[] = [
    {
      id: 's1',
      title: 'Kathua Grant',
      description: 'Desc',
      category: 'subsidy',
      eligibility: 'All',
      deadline: '2027-01-01',
      district: 'Kathua',
      status: 'published',
      postedBy: 'Officer A',
      postedAt: '2026-12-20',
    },
  ];

  assert.equal(filterOutbreaksByDistrict(outbreaks, 'Kathua').length, 1);
  assert.equal(filterOutbreaksByDistrict(outbreaks, 'Samba').length, 1);
  assert.equal(filterSubsidiesByDistrict(subsidies, 'Samba').length, 0);
});

test('buildOutbreaksCsv escapes commas and quotes properly', () => {
  const csv = buildOutbreaksCsv([
    {
      id: 'ob-1',
      type: 'Armyworm',
      crop: 'Maize',
      severity: 'high',
      status: 'active',
      village: 'Nagri, West',
      district: 'Kathua',
      approxLat: 32.39,
      approxLng: 75.5,
      notes: 'Said "urgent"',
      reportedBy: 'Dr. Singh',
      reportedAt: '2026-12-22',
      updatedAt: '2026-12-22',
    },
  ]);
  assert.match(csv, /"Nagri, West"/);
  assert.match(csv, /"Said ""urgent"""/);
});

test('validateBuyerOfferInput rejects invalid prices, quantities, and dates', () => {
  assert.equal(
    validateBuyerOfferInput({
      pricePerQuintal: 350,
      quantityQuintals: 10,
      maxQuantityQuintals: 20,
      pickupDate: '2026-12-28',
    }),
    null,
  );
  assert.ok(
    validateBuyerOfferInput({
      pricePerQuintal: 0,
      quantityQuintals: 10,
      maxQuantityQuintals: 20,
      pickupDate: '2026-12-28',
    }),
  );
  assert.ok(
    validateBuyerOfferInput({
      pricePerQuintal: 350,
      quantityQuintals: 25,
      maxQuantityQuintals: 20,
      pickupDate: '2026-12-28',
    }),
  );
  assert.ok(
    validateBuyerOfferInput({
      pricePerQuintal: 350,
      quantityQuintals: 10,
      maxQuantityQuintals: 20,
      pickupDate: '',
    }),
  );
});
