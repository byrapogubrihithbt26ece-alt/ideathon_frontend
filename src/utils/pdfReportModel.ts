import type { DiagnosisResult } from '../data/cropData';
import type { ForecastDay } from './fungalRisk';
import { summarizeFiveDayWindow } from './fungalRisk';
import {
  buildIrrigationSchedule,
  CropType,
  formatLitersShort,
  HumidityAdviceKey,
  IrrigationAction,
  IrrigationDayPlan,
  IrrigationScheduleSummary,
  SoilType,
} from './irrigationPlan';

export interface FieldSummaryReportInput {
  diagnosis: DiagnosisResult;
  locationLabel: string;
  forecastDays: ForecastDay[];
  forecastSource: 'live' | 'cached' | 'unavailable';
  forecastFetchedAt?: string | null;
  crop: CropType;
  soil: SoilType;
  autoAdjust: boolean;
  schedule?: IrrigationScheduleSummary;
  broadcastAlertText?: string | null;
  generatedAt?: Date;
}

export interface ReportForecastRow {
  dayLabel: string;
  date: string;
  tempLabel: string;
  humidityLabel: string;
  rainLabel: string;
  windLabel: string;
  conditionLabel: string;
  riskLevel: 'low' | 'moderate' | 'high';
  riskScore: number;
  riskLabel: string;
}

export interface ReportIrrigationRow {
  dayLabel: string;
  date: string;
  weatherMeta: string;
  action: IrrigationAction;
  actionLabel: string;
  volumeLabel: string;
  windowLabel: string;
  reason: string;
}

export interface FieldReportModel {
  reportId: string;
  filename: string;
  generatedAtFormatted: string;
  locationLabel: string;
  broadcastAlert: string | null;
  diagnosis: {
    pestName: string;
    cropName: string;
    plotLabel: string;
    confidence: number;
    severity: 'high' | 'medium' | 'low';
    severityLabel: string;
    timestamp: string;
    residueStatus: 'contaminated' | 'clean';
    residueFateLabel: string;
    residueReason: string;
    recommendedBuyer: string;
    steps: Array<{ index: number; title: string; description: string }>;
  };
  weather: {
    hasData: boolean;
    sourceLabel: string;
    updatedLabel: string;
    peakHumidityPct: number;
    totalRainMm: number;
    highRiskCount: number;
    totalDays: number;
    rows: ReportForecastRow[];
  };
  irrigation: {
    cropLabel: string;
    soilLabel: string;
    modeLabel: string;
    nextIrrigationLabel: string;
    rainSkipDays: number;
    humidityHoldDays: number;
    totalRecommendedLabel: string;
    totalSavedLabel: string;
    avgHumidityPct: number;
    totalFiveDayRainMm: number;
    humidityAdviceTitle: string;
    humidityAdviceSummary: string;
    humidityTips: string[];
    rows: ReportIrrigationRow[];
  };
}

const CROP_LABELS: Record<CropType, string> = {
  wheat: 'Wheat',
  paddy: 'Paddy / Rice',
  maize: 'Maize',
  vegetables: 'Vegetables',
};

const SOIL_LABELS: Record<SoilType, string> = {
  loam: 'Loam (balanced)',
  sandy: 'Sandy (fast-draining)',
  clay: 'Clay (holds moisture)',
};

const CONDITION_LABELS: Record<ForecastDay['conditionKey'], string> = {
  clear: 'Clear sky',
  partly_cloudy: 'Partly cloudy',
  overcast: 'Overcast',
  fog: 'Morning fog',
  drizzle: 'Light drizzle',
  rain: 'Rain showers',
  storm: 'Thunderstorm',
};

const RISK_LABELS: Record<ForecastDay['risk']['level'], string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
};

const ACTION_LABELS: Record<IrrigationAction, string> = {
  skip_rain: 'Skip (Rain)',
  hold_humidity: 'Hold (Moisture)',
  light_drip: 'Light Drip',
  irrigate: 'Irrigate',
};

const WINDOW_LABELS: Record<IrrigationDayPlan['windowLabel'], string> = {
  morning_early: '05:30-07:30 AM',
  morning_cool: '06:00-08:30 AM',
  none: 'Pump OFF',
};

const REASON_LABELS: Record<IrrigationDayPlan['reasonKey'], string> = {
  rain_expected_today: 'Rainfall expected today; natural soil recharge.',
  rain_expected_tomorrow: 'Upcoming rain within 48h; pausing pump prevents runoff.',
  high_humidity_hold: 'Air humidity is high; holding water limits fungal leaf wetness.',
  soil_moist_hold: 'Soil moisture remains adequate from recent cool conditions.',
  dry_warm_full: 'Low humidity and dry forecast; run morning root-zone cycle.',
  moderate_light_drip: 'Moderate need with elevated humidity; use light drip only.',
  baseline_schedule: 'Fixed interval schedule (weather automation turned off).',
};

const HUMIDITY_TITLES: Record<HumidityAdviceKey, string> = {
  drain_before_rain: 'Prepare field drainage before rain arrives',
  avoid_overhead_wet: 'Keep foliage dry to block fungal germination',
  morning_root_zone: 'Shift irrigation to early-morning root zone only',
  normal_airflow: 'Balanced humidity across the 5-day window',
};

const HUMIDITY_SUMMARIES: Record<HumidityAdviceKey, string> = {
  drain_before_rain:
    'Incoming rain plus high humidity can trap stagnant water in furrows and trigger blight or root rot.',
  avoid_overhead_wet:
    'Elevated humidity slows evaporation. Keep crop leaves dry to reduce fungal spore germination.',
  morning_root_zone:
    'Water strictly at the root zone in early morning so surface moisture dries before evening dew.',
  normal_airflow:
    'Humidity stays balanced across the 5-day window. Maintain normal furrow airflow and morning cycles.',
};

const HUMIDITY_TIPS: Record<
  'no_overhead' | 'drain_furrows' | 'morning_only' | 'space_canopy',
  string
> = {
  drain_furrows: 'Clear field outlet drains before predicted rain arrives.',
  no_overhead: 'Pause overhead sprinklers; use furrow or drip lines only.',
  morning_only: 'Finish watering before 8:30 AM so leaves dry in sunlight.',
  space_canopy: 'Thin dense shaded edges or prune yellowing lower leaves for airflow.',
};

/**
 * Normalizes punctuation and currency symbols so jsPDF's built-in Helvetica font
 * renders clean text with zero garbled glyphs across every PDF viewer.
 */
export function safePdfText(value: string): string {
  const replaced = value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2022\u00B7]/g, ' | ')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/\u00B0/g, ' deg ')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip non-Latin-1 glyphs not covered by standard PDF Helvetica encoding
  const latin1 = replaced.replace(/[^\x20-\x7E\xA0-\xFF]/g, '').replace(/\s+/g, ' ').trim();
  return latin1 || '-';
}

function slugifyPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
}

function formatIsoDayShort(isoDate: string, idx: number): string {
  if (idx === 0) return `Today (${isoDate.slice(5)})`;
  if (idx === 1) return `Tomorrow (${isoDate.slice(5)})`;
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${weekdays[parsed.getDay()]} (${isoDate.slice(5)})`;
}

export function buildReportFilename(
  diagnosis: Pick<DiagnosisResult, 'cropName' | 'pestName'>,
  locationLabel: string,
  date: Date = new Date(),
): string {
  const cropSlug = slugifyPart(diagnosis.cropName) || 'crop';
  const pestSlug = slugifyPart(diagnosis.pestName) || 'scan';
  const locSlug = slugifyPart(locationLabel.split(',')[0] || locationLabel) || 'field';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `cropcycle-report-${cropSlug}-${pestSlug}-${locSlug}-${yyyy}-${mm}-${dd}.pdf`;
}

export function buildReportDataModel(input: FieldSummaryReportInput): FieldReportModel {
  const now = input.generatedAt ?? new Date();
  const weatherSummary = summarizeFiveDayWindow(input.forecastDays);
  const schedule =
    input.schedule ??
    buildIrrigationSchedule(input.forecastDays, input.crop, input.soil, input.autoAdjust);

  const generatedAtFormatted = safePdfText(
    `${now.toISOString().slice(0, 10)} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')} Local`,
  );

  const shortStamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(
    2,
    '0',
  )}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes(),
  ).padStart(2, '0')}`;
  const reportId = `CC-${shortStamp}`;

  const isContaminated = input.diagnosis.residueStatus === 'contaminated';
  const severityLabel =
    input.diagnosis.severity === 'high'
      ? 'High Risk'
      : input.diagnosis.severity === 'medium'
        ? 'Moderate Risk'
        : 'Low Risk';

  const sourceLabel =
    input.forecastSource === 'live'
      ? 'Live Open-Meteo Forecast'
      : input.forecastSource === 'cached'
        ? 'Offline Cached Forecast'
        : 'Forecast Unavailable';

  const updatedLabel = input.forecastFetchedAt
    ? safePdfText(input.forecastFetchedAt.replace('T', ' ').slice(0, 16))
    : generatedAtFormatted;

  const forecastRows: ReportForecastRow[] = input.forecastDays.map((d, idx) => ({
    dayLabel: formatIsoDayShort(d.date, idx),
    date: d.date,
    tempLabel: `${d.tempMaxC}/${d.tempMinC} C`,
    humidityLabel: `${d.humidityPct}%`,
    rainLabel:
      typeof d.precipProbPct === 'number'
        ? `${d.precipMm} mm (${d.precipProbPct}%)`
        : `${d.precipMm} mm`,
    windLabel:
      typeof d.windGustKmh === 'number' && d.windGustKmh > d.windKmh
        ? `${d.windKmh}/${d.windGustKmh}`
        : `${d.windKmh} km/h`,
    conditionLabel: CONDITION_LABELS[d.conditionKey],
    riskLevel: d.risk.level,
    riskScore: d.risk.score,
    riskLabel: `${RISK_LABELS[d.risk.level]} (${d.risk.score}/100)`,
  }));

  const irrigationRows: ReportIrrigationRow[] = schedule.plans.map((p) => {
    const day = input.forecastDays[p.dayIndex];
    const volumeLabel =
      p.recommendedMm > 0
        ? `${p.recommendedMm} mm (${formatLitersShort(p.litersPerAcre)})`
        : p.savedLitersPerAcre > 0
          ? `0 L (${formatLitersShort(p.savedLitersPerAcre)} saved)`
          : '0 L';
    return {
      dayLabel: formatIsoDayShort(p.date, p.dayIndex),
      date: p.date,
      weatherMeta: `Rain ${day?.precipMm ?? 0} mm | RH ${p.humidityPct}%`,
      action: p.action,
      actionLabel: ACTION_LABELS[p.action],
      volumeLabel,
      windowLabel: WINDOW_LABELS[p.windowLabel],
      reason: REASON_LABELS[p.reasonKey],
    };
  });

  const nextIrrigationLabel = schedule.nextIrrigateDay
    ? `${formatIsoDayShort(schedule.nextIrrigateDay.date, schedule.nextIrrigateDay.dayIndex)} | ${WINDOW_LABELS[schedule.nextIrrigateDay.windowLabel]}`
    : 'None needed in 5 days';

  const broadcastText =
    input.broadcastAlertText && input.broadcastAlertText.trim().length > 0
      ? safePdfText(input.broadcastAlertText)
      : null;

  return {
    reportId,
    filename: buildReportFilename(input.diagnosis, input.locationLabel, now),
    generatedAtFormatted,
    locationLabel: safePdfText(input.locationLabel),
    broadcastAlert: broadcastText,
    diagnosis: {
      pestName: safePdfText(input.diagnosis.pestName),
      cropName: safePdfText(input.diagnosis.cropName),
      plotLabel: safePdfText(input.diagnosis.plotLabel),
      confidence: Math.round(input.diagnosis.confidence),
      severity: input.diagnosis.severity,
      severityLabel,
      timestamp: safePdfText(input.diagnosis.timestamp),
      residueStatus: input.diagnosis.residueStatus,
      residueFateLabel: isContaminated
        ? 'Contaminated - Compost / Biogas Only'
        : 'Verified Clean Residue - Market Eligible',
      residueReason: safePdfText(input.diagnosis.residueReason),
      recommendedBuyer: safePdfText(input.diagnosis.recommendedBuyer),
      steps: input.diagnosis.steps.map((s, idx) => ({
        index: idx + 1,
        title: safePdfText(s.title),
        description: safePdfText(s.description),
      })),
    },
    weather: {
      hasData: input.forecastDays.length > 0,
      sourceLabel,
      updatedLabel,
      peakHumidityPct: weatherSummary.peakHumidityDay?.humidityPct ?? 0,
      totalRainMm: weatherSummary.totalPrecipMm,
      highRiskCount: weatherSummary.highRiskCount,
      totalDays: input.forecastDays.length,
      rows: forecastRows,
    },
    irrigation: {
      cropLabel: CROP_LABELS[input.crop],
      soilLabel: SOIL_LABELS[input.soil],
      modeLabel: input.autoAdjust ? 'Auto-Adjust (Rain & Humidity)' : 'Fixed Baseline Interval',
      nextIrrigationLabel,
      rainSkipDays: schedule.rainSkipDays,
      humidityHoldDays: schedule.humidityHoldDays,
      totalRecommendedLabel: `${formatLitersShort(schedule.totalRecommendedLiters)} / acre`,
      totalSavedLabel: `${formatLitersShort(schedule.totalSavedLiters)} / acre`,
      avgHumidityPct: schedule.avgHumidityPct,
      totalFiveDayRainMm: schedule.totalFiveDayRainMm,
      humidityAdviceTitle: HUMIDITY_TITLES[schedule.humidityAdviceKey],
      humidityAdviceSummary: HUMIDITY_SUMMARIES[schedule.humidityAdviceKey],
      humidityTips: schedule.humidityActions.map((k) => HUMIDITY_TIPS[k]),
      rows: irrigationRows,
    },
  };
}
