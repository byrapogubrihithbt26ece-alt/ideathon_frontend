import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessFungalRisk,
  assessRainAlert,
  assessWindAlert,
  mapWmoCode,
  parseOpenMeteoDaily,
  summarizeFiveDayWindow,
  WEATHER_LOCATIONS,
} from './fungalRisk';

test('assessFungalRisk classifies warm, humid, rainy, calm day as high risk', () => {
  const result = assessFungalRisk({
    tempMaxC: 27,
    tempMinC: 19,
    humidityPct: 88,
    precipMm: 12,
    windKmh: 8,
  });
  assert.equal(result.level, 'high');
  assert.equal(result.watchKey, 'rust_blight');
  assert.equal(result.actionKey, 'spray_preventive');
  assert.ok(result.score >= 70 && result.score <= 100);
});

test('assessFungalRisk classifies dry, breezy, hot day as low risk', () => {
  const result = assessFungalRisk({
    tempMaxC: 39,
    tempMinC: 26,
    humidityPct: 35,
    precipMm: 0,
    windKmh: 24,
  });
  assert.equal(result.level, 'low');
  assert.equal(result.watchKey, 'low_spore');
  assert.equal(result.actionKey, 'normal_conditions');
  assert.ok(result.score < 42);
});

test('assessFungalRisk classifies moderately humid day as moderate risk', () => {
  const result = assessFungalRisk({
    tempMaxC: 29,
    tempMinC: 18,
    humidityPct: 72,
    precipMm: 0,
    windKmh: 15,
  });
  assert.equal(result.level, 'moderate');
  assert.equal(result.watchKey, 'mildew_spot');
});

test('assessRainAlert and assessWindAlert classify agricultural thresholds accurately', () => {
  assert.equal(assessRainAlert({ precipProbPct: 72, precipMm: 0.5 }).level, 'high');
  assert.equal(assessRainAlert({ precipProbPct: 20, precipMm: 6.2 }).level, 'high');
  assert.equal(assessRainAlert({ precipProbPct: 45, precipMm: 0.2 }).level, 'moderate');
  assert.equal(assessRainAlert({ precipProbPct: 12, precipMm: 0 }).level, 'low');

  assert.equal(assessWindAlert({ windKmh: 30, windGustKmh: 34 }).level, 'high');
  assert.equal(assessWindAlert({ windKmh: 16, windGustKmh: 42 }).level, 'high');
  assert.equal(assessWindAlert({ windKmh: 20, windGustKmh: 26 }).level, 'caution');
  assert.equal(assessWindAlert({ windKmh: 12, windGustKmh: 19 }).level, 'safe');
});

test('WEATHER_LOCATIONS includes five Kathua district blocks', () => {
  const kathuaBlocks = WEATHER_LOCATIONS.filter((l) => l.group === 'kathua').map((l) => l.id);
  assert.deepEqual(kathuaBlocks, ['kathua', 'nagri', 'barnoti', 'hiranagar', 'lakhanpur']);
});

test('mapWmoCode maps rain, fog, and clear codes correctly', () => {
  assert.equal(mapWmoCode(0).conditionKey, 'clear');
  assert.equal(mapWmoCode(45).conditionKey, 'fog');
  assert.equal(mapWmoCode(63).conditionKey, 'rain');
  assert.equal(mapWmoCode(95).conditionKey, 'storm');
});

test('parseOpenMeteoDaily returns max 5 normalized days with rain prob and wind alerts', () => {
  assert.throws(() => parseOpenMeteoDaily({}), /missing daily entries/);

  const days = parseOpenMeteoDaily({
    daily: {
      time: [
        '2026-12-19',
        '2026-12-20',
        '2026-12-21',
        '2026-12-22',
        '2026-12-23',
        '2026-12-24',
      ],
      temperature_2m_max: [26, 25, 24, 28, 29, 30],
      temperature_2m_min: [15, 16, 17, 15, 14, 14],
      relative_humidity_2m_mean: [62, 86, 80, 52, 48, 40],
      precipitation_sum: [0, 8.4, 2.1, 0, 0, 0],
      precipitation_probability_max: [10, 85, 50, 15, 5, 0],
      wind_speed_10m_max: [14, 9, 11, 20, 31, 22],
      wind_gusts_10m_max: [20, 18, 22, 32, 46, 30],
      weather_code: [1, 61, 3, 0, 0, 0],
    },
  });

  assert.equal(days.length, 5);
  assert.equal(days[1].risk.level, 'high');
  assert.equal(days[1].precipProbPct, 85);
  assert.equal(days[1].rainAlert?.level, 'high');
  assert.equal(days[2].risk.level, 'high');
  assert.equal(days[2].rainAlert?.level, 'moderate');
  assert.equal(days[3].windAlert?.level, 'caution');
  assert.equal(days[4].risk.level, 'low');
  assert.equal(days[4].windGustKmh, 46);
  assert.equal(days[4].windAlert?.level, 'high');

  const summary = summarizeFiveDayWindow(days);
  assert.equal(summary.overallLevel, 'high');
  assert.equal(summary.highRiskCount, 2);
  assert.equal(summary.rainAlertCount, 2);
  assert.equal(summary.windAlertCount, 2);
  assert.equal(summary.peakHumidityDay?.date, '2026-12-20');
  assert.equal(summary.peakRainProbDay?.date, '2026-12-20');
  assert.equal(summary.maxWindDay?.date, '2026-12-23');
  assert.equal(summary.totalPrecipMm, 10.5);
});
