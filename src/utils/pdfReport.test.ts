import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_DIAGNOSIS } from '../data/cropData';
import type { ForecastDay } from './fungalRisk';
import { createFieldReportPdf } from './pdfReport';
import {
  buildReportDataModel,
  buildReportFilename,
  safePdfText,
} from './pdfReportModel';

const SAMPLE_DAYS: ForecastDay[] = [
  {
    date: '2026-12-21',
    tempMaxC: 24,
    tempMinC: 11,
    humidityPct: 82,
    precipMm: 6.5,
    windKmh: 9,
    weatherCode: 61,
    conditionKey: 'rain',
    icon: 'rainy',
    risk: { score: 78, level: 'high', watchKey: 'rust_blight', actionKey: 'spray_preventive' },
  },
  {
    date: '2026-12-22',
    tempMaxC: 25,
    tempMinC: 12,
    humidityPct: 76,
    precipMm: 0.4,
    windKmh: 12,
    weatherCode: 2,
    conditionKey: 'partly_cloudy',
    icon: 'partly_cloudy_day',
    risk: { score: 54, level: 'moderate', watchKey: 'mildew_spot', actionKey: 'monitor_canopy' },
  },
  {
    date: '2026-12-23',
    tempMaxC: 27,
    tempMinC: 13,
    humidityPct: 60,
    precipMm: 0,
    windKmh: 14,
    weatherCode: 0,
    conditionKey: 'clear',
    icon: 'wb_sunny',
    risk: { score: 26, level: 'low', watchKey: 'low_spore', actionKey: 'normal_conditions' },
  },
];

test('safePdfText normalizes Unicode punctuation and currency for Helvetica PDF output', () => {
  assert.equal(safePdfText('Rate: ₹340 • Plot 4B — “Maize”'), 'Rate: Rs. 340 | Plot 4B - "Maize"');
  assert.equal(safePdfText('24°C\u00A0clear'), '24 deg C clear');
  assert.equal(safePdfText('   '), '-');
});

test('buildReportFilename produces a safe dated slug', () => {
  const name = buildReportFilename(
    { cropName: 'Maize', pestName: 'Fall Armyworm' },
    'Kathua, J&K',
    new Date('2026-12-21T10:00:00Z'),
  );
  assert.equal(name, 'cropcycle-report-maize-fall-armyworm-kathua-2026-12-21.pdf');
});

test('buildReportDataModel combines diagnosis, broadcast alert, weather, and irrigation', () => {
  const model = buildReportDataModel({
    diagnosis: INITIAL_DIAGNOSIS,
    locationLabel: 'Kathua, J&K',
    forecastDays: SAMPLE_DAYS,
    forecastSource: 'live',
    forecastFetchedAt: '2026-12-21T14:00:00Z',
    crop: 'wheat',
    soil: 'loam',
    autoAdjust: true,
    broadcastAlertText: 'Inspect whorl rows before sunrise.',
    generatedAt: new Date('2026-12-21T14:05:00Z'),
  });

  assert.equal(model.diagnosis.pestName, 'Fall Armyworm');
  assert.equal(model.diagnosis.residueStatus, 'contaminated');
  assert.equal(model.diagnosis.steps.length, 3);
  assert.equal(model.broadcastAlert, 'Inspect whorl rows before sunrise.');
  assert.equal(model.weather.hasData, true);
  assert.equal(model.weather.rows.length, 3);
  assert.equal(model.irrigation.rows.length, 3);
  assert.equal(model.irrigation.rows[0].action, 'skip_rain');
  assert.match(model.irrigation.modeLabel, /Auto-Adjust/i);
});

test('buildReportDataModel handles missing weather forecast gracefully', () => {
  const model = buildReportDataModel({
    diagnosis: { ...INITIAL_DIAGNOSIS, residueStatus: 'clean', severity: 'low' },
    locationLabel: 'Ludhiana, Punjab',
    forecastDays: [],
    forecastSource: 'unavailable',
    crop: 'paddy',
    soil: 'clay',
    autoAdjust: false,
  });

  assert.equal(model.weather.hasData, false);
  assert.equal(model.weather.rows.length, 0);
  assert.equal(model.diagnosis.residueStatus, 'clean');
  assert.match(model.diagnosis.residueFateLabel, /Verified Clean/);
  assert.match(model.irrigation.modeLabel, /Baseline/);
});

test('createFieldReportPdf outputs a valid multi-section binary PDF document', () => {
  const { doc, filename } = createFieldReportPdf({
    diagnosis: INITIAL_DIAGNOSIS,
    locationLabel: 'Kathua, J&K',
    forecastDays: SAMPLE_DAYS,
    forecastSource: 'live',
    crop: 'maize',
    soil: 'sandy',
    autoAdjust: true,
    broadcastAlertText: 'Early blight alert reported in Nagri Parole.',
    generatedAt: new Date('2026-12-21T14:05:00Z'),
  });

  assert.equal(filename.endsWith('.pdf'), true);
  const raw = doc.output('arraybuffer');
  const bytes = new Uint8Array(raw);
  const header = new TextDecoder().decode(bytes.slice(0, 5));
  assert.equal(header, '%PDF-');
  assert.ok(bytes.byteLength > 3000, `Expected PDF > 3000 bytes, got ${bytes.byteLength}`);
});
