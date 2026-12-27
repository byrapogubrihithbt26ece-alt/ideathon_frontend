import assert from 'node:assert/strict';
import test from 'node:test';
import { RESIDUE_BUYERS } from '../data/cropData';
import {
  canRouteResidue,
  getFirstAllowedBuyer,
  sortBuyersForResidue,
} from './residueRouting';

test('canRouteResidue blocks clean-only buyers for contaminated residue', () => {
  assert.equal(canRouteResidue('contaminated', { acceptsContaminated: false }), false);
  assert.equal(canRouteResidue('contaminated', { acceptsContaminated: true }), true);
});

test('canRouteResidue allows all buyers for clean residue', () => {
  assert.equal(canRouteResidue('clean', { acceptsContaminated: false }), true);
  assert.equal(canRouteResidue('clean', { acceptsContaminated: true }), true);
});

test('canRouteResidue matches real cropData buyers correctly', () => {
  const byId = Object.fromEntries(RESIDUE_BUYERS.map((b) => [b.id, b]));
  assert.equal(canRouteResidue('contaminated', byId['kathua-biopower']), true);
  assert.equal(canRouteResidue('contaminated', byId['basohli-compost']), true);
  assert.equal(canRouteResidue('contaminated', byId['ravi-paper-mill']), false);
  assert.equal(canRouteResidue('contaminated', byId['shivalik-mushroom']), false);
  assert.equal(canRouteResidue('clean', byId['ravi-paper-mill']), true);
  assert.equal(canRouteResidue('clean', byId['shivalik-mushroom']), true);
});

test('sortBuyersForResidue places allowed buyers first when contaminated', () => {
  const sorted = sortBuyersForResidue(RESIDUE_BUYERS, 'contaminated');
  assert.equal(sorted.length, RESIDUE_BUYERS.length);
  assert.equal(sorted[0].acceptsContaminated, true);
  assert.equal(sorted[1].acceptsContaminated, true);
  assert.equal(sorted[2].acceptsContaminated, false);
  assert.equal(sorted[3].acceptsContaminated, false);
  // Original array must not be mutated
  assert.equal(RESIDUE_BUYERS[1].acceptsContaminated, false);
});

test('getFirstAllowedBuyer selects the first permitted buyer for status', () => {
  const contaminatedPick = getFirstAllowedBuyer(RESIDUE_BUYERS, 'contaminated');
  assert.equal(contaminatedPick?.id, 'kathua-biopower');

  const blockedOnly = RESIDUE_BUYERS.filter((b) => !b.acceptsContaminated);
  assert.equal(getFirstAllowedBuyer(blockedOnly, 'contaminated'), null);
  assert.equal(getFirstAllowedBuyer(blockedOnly, 'clean')?.acceptsContaminated, false);
});
