import test from 'node:test';
import assert from 'node:assert/strict';
import type { ForecastDay } from './fungalRisk';
import { buildIrrigationSchedule, formatLitersShort } from './irrigationPlan';

function makeDay(
  date: string,
  overrides: Partial<ForecastDay> = {},
): ForecastDay {
  return {
    date,
    tempMaxC: 26,
    tempMinC: 15,
    humidityPct: 58,
    precipMm: 0,
    windKmh: 12,
    weatherCode: 0,
    icon: 'wb_sunny',
    conditionKey: 'clear',
    risk: {
      level: 'low',
      score: 28,
      watchKey: 'low_spore',
      actionKey: 'normal_conditions',
    },
    ...overrides,
  };
}

test('buildIrrigationSchedule skips irrigation automatically when rain falls today or tomorrow', () => {
  const days: ForecastDay[] = [
    makeDay('2026-12-19', { precipMm: 0, humidityPct: 72 }),
    makeDay('2026-12-20', { precipMm: 9.5, humidityPct: 86 }),
    makeDay('2026-12-21', { precipMm: 4.2, humidityPct: 84 }),
    makeDay('2026-12-22', { precipMm: 0, humidityPct: 76 }),
    makeDay('2026-12-23', { precipMm: 0, humidityPct: 68 }),
  ];

  const schedule = buildIrrigationSchedule(days, 'wheat', 'loam', true);
  assert.equal(schedule.plans.length, 5);
  // Day 0 skips because 9.5mm rain is predicted tomorrow
  assert.equal(schedule.plans[0].action, 'skip_rain');
  assert.equal(schedule.plans[0].reasonKey, 'rain_expected_tomorrow');
  // Day 1 skips because 9.5mm falls today
  assert.equal(schedule.plans[1].action, 'skip_rain');
  assert.equal(schedule.plans[1].reasonKey, 'rain_expected_today');
  assert.equal(schedule.rainSkipDays, 3);
  assert.equal(schedule.humidityAdviceKey, 'drain_before_rain');
  assert.ok(schedule.totalSavedLiters > 0);
});

test('buildIrrigationSchedule holds watering when humidity is very high with calm air', () => {
  const days: ForecastDay[] = [
    makeDay('2026-12-19', { humidityPct: 84, tempMaxC: 20, windKmh: 4 }),
    makeDay('2026-12-20', { humidityPct: 88, tempMaxC: 20, windKmh: 3 }),
    makeDay('2026-12-21', { humidityPct: 90, tempMaxC: 19, windKmh: 4 }),
    makeDay('2026-12-22', { humidityPct: 86, tempMaxC: 20, windKmh: 5 }),
    makeDay('2026-12-23', { humidityPct: 82, tempMaxC: 21, windKmh: 6 }),
  ];

  const schedule = buildIrrigationSchedule(days, 'wheat', 'loam', true);
  assert.equal(schedule.plans[0].action, 'hold_humidity');
  assert.equal(schedule.plans[0].reasonKey, 'high_humidity_hold');
  assert.ok(schedule.humidityHoldDays >= 2);
  assert.equal(schedule.humidityAdviceKey, 'avoid_overhead_wet');
});

test('buildIrrigationSchedule schedules irrigation earlier for sandy soil than clay on dry hot days', () => {
  const hotDryDays: ForecastDay[] = [
    makeDay('2026-12-19', { tempMaxC: 35, humidityPct: 36, windKmh: 20 }),
    makeDay('2026-12-20', { tempMaxC: 36, humidityPct: 34, windKmh: 18 }),
    makeDay('2026-12-21', { tempMaxC: 34, humidityPct: 38, windKmh: 19 }),
    makeDay('2026-12-22', { tempMaxC: 35, humidityPct: 35, windKmh: 17 }),
    makeDay('2026-12-23', { tempMaxC: 36, humidityPct: 32, windKmh: 21 }),
  ];

  const sandy = buildIrrigationSchedule(hotDryDays, 'maize', 'sandy', true);
  const clay = buildIrrigationSchedule(hotDryDays, 'maize', 'clay', true);
  assert.equal(sandy.plans[0].action, 'irrigate');
  assert.ok(sandy.totalRecommendedLiters > clay.totalRecommendedLiters);
});

test('buildIrrigationSchedule respects autoAdjust=false baseline mode and empty inputs', () => {
  const empty = buildIrrigationSchedule([], 'wheat', 'loam');
  assert.equal(empty.plans.length, 0);
  assert.equal(empty.totalSavedLiters, 0);

  const rainy: ForecastDay[] = [
    makeDay('2026-12-19', { precipMm: 12, humidityPct: 88 }),
    makeDay('2026-12-20', { precipMm: 8, humidityPct: 85 }),
  ];
  const baseline = buildIrrigationSchedule(rainy, 'wheat', 'loam', false);
  assert.equal(baseline.plans[0].action, 'irrigate');
  assert.equal(baseline.totalSavedLiters, 0);
  assert.equal(formatLitersShort(56658), '56.7k L');
  assert.equal(formatLitersShort(0), '0 L');
});
