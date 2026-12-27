import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_DIAGNOSIS, INITIAL_VILLAGE_NODES } from '../data/cropData';
import {
  buildHomePestAdvisories,
  buildSpokenAdvisoryScript,
  getSpeechLocale,
  hasMatchingVoice,
  pickPreferredVoice,
} from './advisorySpeech';

test('getSpeechLocale maps English, Hindi, and Dogri (fallback) to Indian speech locales', () => {
  assert.equal(getSpeechLocale('en'), 'en-IN');
  assert.equal(getSpeechLocale('hi'), 'hi-IN');
  assert.equal(getSpeechLocale('doi'), 'hi-IN');
});

test('Dogri audio script and voice picker fall back cleanly to hi-IN without crashing', () => {
  const [scan] = buildHomePestAdvisories(INITIAL_DIAGNOSIS, INITIAL_VILLAGE_NODES, null);
  const doiScript = buildSpokenAdvisoryScript(scan, 'doi');
  assert.match(doiScript, /सलाह:/);
  assert.equal(doiScript.endsWith('।'), true);

  const voices = [{ lang: 'hi-IN', name: 'Hindi Voice', localService: true }];
  assert.equal(pickPreferredVoice(voices, 'doi')?.name, 'Hindi Voice');
  assert.equal(hasMatchingVoice(voices, 'doi'), true);
});

test('buildHomePestAdvisories includes field scan and active hotspot alerts', () => {
  const items = buildHomePestAdvisories(INITIAL_DIAGNOSIS, INITIAL_VILLAGE_NODES, null);

  assert.equal(items.length, 3);
  assert.equal(items[0].id, `scan-${INITIAL_DIAGNOSIS.id}`);
  assert.equal(items[0].severity, 'high');
  assert.match(items[0].title.en, /Fall Armyworm/i);
  assert.match(items[0].title.hi, /फॉल आर्मीवर्म/);

  assert.equal(items[1].id, 'village-nagri-parole');
  assert.equal(items[2].id, 'village-barnoti');
  assert.match(items[2].title.hi, /गाजर घास/);
});

test('buildHomePestAdvisories prepends officer broadcast when present', () => {
  const items = buildHomePestAdvisories(
    INITIAL_DIAGNOSIS,
    INITIAL_VILLAGE_NODES,
    'Spray neem oil before rain arrives.',
  );

  assert.equal(items[0].id, 'officer-broadcast');
  assert.equal(items[0].severity, 'high');
  assert.equal(items[0].summary.en, 'Spray neem oil before rain arrives.');
  assert.match(items[0].summary.hi, /Spray neem oil before rain arrives\./);
});

test('buildHomePestAdvisories shows calm regional status when no active hotspots exist', () => {
  const safeVillages = INITIAL_VILLAGE_NODES.filter((v) => v.riskLevel === 'safe');
  const cleanDiagnosis = {
    ...INITIAL_DIAGNOSIS,
    id: 'diag-clean',
    pestName: 'Healthy Crop',
    severity: 'low' as const,
    residueStatus: 'clean' as const,
    residueReason: 'Verified clean wheat straw ready for sale.',
  };

  const items = buildHomePestAdvisories(cleanDiagnosis, safeVillages, null);
  assert.equal(items.length, 2);
  assert.equal(items[0].severity, 'low');
  assert.match(items[0].title.hi, /स्वस्थ फसल/);
  assert.equal(items[1].id, 'all-clear');
});

test('buildSpokenAdvisoryScript formats natural punctuation in English and Hindi', () => {
  const [scan] = buildHomePestAdvisories(INITIAL_DIAGNOSIS, INITIAL_VILLAGE_NODES, null);

  const enScript = buildSpokenAdvisoryScript(scan, 'en');
  assert.match(enScript, /Recommended action:/);
  assert.equal(enScript.endsWith('.'), true);
  assert.equal(enScript.includes('..'), false);

  const hiScript = buildSpokenAdvisoryScript(scan, 'hi');
  assert.match(hiScript, /सलाह:/);
  assert.equal(hiScript.endsWith('।'), true);
  assert.equal(hiScript.includes('।।'), false);
});

test('pickPreferredVoice prioritizes exact locale, then prefix, then localService', () => {
  const voices = [
    { lang: 'en-US', name: 'US Remote', localService: false },
    { lang: 'en-GB', name: 'UK Local', localService: true },
    { lang: 'en_IN', name: 'IN Remote', localService: false },
    { lang: 'en-IN', name: 'IN Local', localService: true },
    { lang: 'hi-IN', name: 'Hindi Voice', localService: true },
  ];

  assert.equal(pickPreferredVoice(voices, 'en')?.name, 'IN Local');
  assert.equal(pickPreferredVoice(voices, 'hi')?.name, 'Hindi Voice');
  assert.equal(hasMatchingVoice(voices, 'hi'), true);

  const englishOnly = voices.filter((v) => v.lang.startsWith('en'));
  assert.equal(pickPreferredVoice(englishOnly, 'hi'), null);
  assert.equal(hasMatchingVoice(englishOnly, 'hi'), false);
});
