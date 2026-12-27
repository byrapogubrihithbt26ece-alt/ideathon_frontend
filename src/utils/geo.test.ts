import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_VILLAGE_NODES } from '../data/cropData';
import { findNearestVillage, haversineDistanceKm } from './geo';

test('haversineDistanceKm returns 0 for identical coordinates', () => {
  assert.equal(haversineDistanceKm(32.3865, 75.518, 32.3865, 75.518), 0);
});

test('haversineDistanceKm computes approximate Kathua to Hiranagar distance', () => {
  const km = haversineDistanceKm(32.3912, 75.5024, 32.451, 75.2741);
  assert.ok(km > 20 && km < 26, `Expected ~22 km, got ${km}`);
});

test('findNearestVillage matches each village cluster correctly', () => {
  const nearNagri = findNearestVillage(32.392, 75.503, INITIAL_VILLAGE_NODES);
  assert.equal(nearNagri?.village.id, 'nagri-parole');
  assert.ok((nearNagri?.distanceKm ?? 99) < 0.5);

  const nearBarnoti = findNearestVillage(32.371, 75.542, INITIAL_VILLAGE_NODES);
  assert.equal(nearBarnoti?.village.id, 'barnoti');

  const nearHiranagar = findNearestVillage(32.452, 75.275, INITIAL_VILLAGE_NODES);
  assert.equal(nearHiranagar?.village.id, 'hiranagar');

  const nearLakhanpur = findNearestVillage(32.365, 75.604, INITIAL_VILLAGE_NODES);
  assert.equal(nearLakhanpur?.village.id, 'lakhanpur');
});

test('findNearestVillage handles invalid inputs and empty lists safely', () => {
  assert.equal(findNearestVillage(32.39, 75.5, []), null);
  assert.equal(findNearestVillage(Number.NaN, 75.5, INITIAL_VILLAGE_NODES), null);
});
