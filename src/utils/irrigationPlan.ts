import type { ForecastDay } from './fungalRisk';

export type CropType = 'wheat' | 'paddy' | 'maize' | 'vegetables';
export type SoilType = 'loam' | 'sandy' | 'clay';

export type IrrigationAction = 'skip_rain' | 'hold_humidity' | 'light_drip' | 'irrigate';

export type HumidityAdviceKey =
  | 'drain_before_rain'
  | 'avoid_overhead_wet'
  | 'morning_root_zone'
  | 'normal_airflow';

export interface CropProfile {
  id: CropType;
  dailyDemandMm: number;
  baseDepthMm: number;
  humidityHoldPct: number;
  defaultIntervalDays: number;
}

export interface SoilProfile {
  id: SoilType;
  retentionFactor: number; // >1 holds water longer, <1 drains faster
}

export const CROP_PROFILES: Record<CropType, CropProfile> = {
  wheat: {
    id: 'wheat',
    dailyDemandMm: 3.5,
    baseDepthMm: 14,
    humidityHoldPct: 80,
    defaultIntervalDays: 2,
  },
  paddy: {
    id: 'paddy',
    dailyDemandMm: 6.0,
    baseDepthMm: 22,
    humidityHoldPct: 86,
    defaultIntervalDays: 1,
  },
  maize: {
    id: 'maize',
    dailyDemandMm: 4.5,
    baseDepthMm: 16,
    humidityHoldPct: 79,
    defaultIntervalDays: 2,
  },
  vegetables: {
    id: 'vegetables',
    dailyDemandMm: 4.8,
    baseDepthMm: 10,
    humidityHoldPct: 76,
    defaultIntervalDays: 1,
  },
};

export const SOIL_PROFILES: Record<SoilType, SoilProfile> = {
  sandy: { id: 'sandy', retentionFactor: 0.75 },
  loam: { id: 'loam', retentionFactor: 1.0 },
  clay: { id: 'clay', retentionFactor: 1.25 },
};

// 1 mm rainfall/irrigation over 1 acre = 4,046.86 liters
export const LITERS_PER_MM_PER_ACRE = 4047;

export interface IrrigationDayPlan {
  date: string;
  dayIndex: number;
  action: IrrigationAction;
  recommendedMm: number;
  baselineMm: number;
  litersPerAcre: number;
  savedLitersPerAcre: number;
  upcoming48hRainMm: number;
  humidityPct: number;
  tempMaxC: number;
  windKmh: number;
  windowLabel: 'morning_early' | 'morning_cool' | 'none';
  reasonKey:
    | 'rain_expected_today'
    | 'rain_expected_tomorrow'
    | 'high_humidity_hold'
    | 'soil_moist_hold'
    | 'dry_warm_full'
    | 'moderate_light_drip'
    | 'baseline_schedule';
}

export interface IrrigationScheduleSummary {
  plans: IrrigationDayPlan[];
  rainSkipDays: number;
  humidityHoldDays: number;
  irrigateDays: number;
  totalRecommendedLiters: number;
  totalSavedLiters: number;
  nextIrrigateDay: IrrigationDayPlan | null;
  avgHumidityPct: number;
  totalFiveDayRainMm: number;
  humidityAdviceKey: HumidityAdviceKey;
  humidityActions: Array<'no_overhead' | 'drain_furrows' | 'morning_only' | 'space_canopy'>;
}

/**
 * Computes a deterministic 5-day automated irrigation schedule and humidity
 * management plan tailored to upcoming Open-Meteo rainfall predictions, crop
 * moisture demand, and soil retention.
 */
export function buildIrrigationSchedule(
  days: ForecastDay[],
  crop: CropType,
  soil: SoilType,
  autoAdjust = true,
): IrrigationScheduleSummary {
  if (days.length === 0) {
    return {
      plans: [],
      rainSkipDays: 0,
      humidityHoldDays: 0,
      irrigateDays: 0,
      totalRecommendedLiters: 0,
      totalSavedLiters: 0,
      nextIrrigateDay: null,
      avgHumidityPct: 0,
      totalFiveDayRainMm: 0,
      humidityAdviceKey: 'normal_airflow',
      humidityActions: ['morning_only'],
    };
  }

  const cropProfile = CROP_PROFILES[crop];
  const soilProfile = SOIL_PROFILES[soil];
  // Rolling soil-moisture balance in mm (positive = surplus, negative = deficit)
  let moistureBalanceMm = 0;

  const plans: IrrigationDayPlan[] = [];
  let rainSkipDays = 0;
  let humidityHoldDays = 0;
  let irrigateDays = 0;
  let totalRecommendedLiters = 0;
  let totalSavedLiters = 0;
  let humiditySum = 0;
  let totalFiveDayRainMm = 0;

  for (let i = 0; i < days.length; i += 1) {
    const day = days[i];
    const nextDay = days[i + 1];
    const rainToday = day.precipMm;
    const rainTomorrow = nextDay ? nextDay.precipMm : 0;
    const upcoming48hRainMm = Number((rainToday + rainTomorrow).toFixed(1));
    humiditySum += day.humidityPct;
    totalFiveDayRainMm += rainToday;

    // Baseline schedule without weather automation (used to compute real water saved)
    const isBaselineDay = i % cropProfile.defaultIntervalDays === 0;
    const baselineMm = isBaselineDay ? cropProfile.baseDepthMm : 0;

    // Effective evapotranspiration drops when air is cool/humid and rises when hot/breezy
    const tempFactor = day.tempMaxC >= 33 ? 1.25 : day.tempMaxC <= 20 ? 0.78 : 1.0;
    const humFactor = day.humidityPct >= 80 ? 0.65 : day.humidityPct <= 45 ? 1.2 : 1.0;
    const windFactor = day.windKmh >= 18 ? 1.15 : 1.0;
    const effectiveDemandMm =
      cropProfile.dailyDemandMm * tempFactor * humFactor * windFactor;

    // Soil absorbs rainfall scaled by retention (capped against runoff)
    const usableRainMm = Math.min(24, rainToday * soilProfile.retentionFactor);
    moistureBalanceMm = Math.max(-30, Math.min(24, moistureBalanceMm + usableRainMm - effectiveDemandMm));

    let action: IrrigationAction;
    let recommendedMm = 0;
    let windowLabel: IrrigationDayPlan['windowLabel'] = 'none';
    let reasonKey: IrrigationDayPlan['reasonKey'];

    if (!autoAdjust) {
      if (isBaselineDay) {
        action = 'irrigate';
        recommendedMm = baselineMm;
        windowLabel = 'morning_cool';
        reasonKey = 'baseline_schedule';
      } else {
        action = 'hold_humidity';
        recommendedMm = 0;
        windowLabel = 'none';
        reasonKey = 'soil_moist_hold';
      }
    } else if (rainToday >= 4) {
      action = 'skip_rain';
      recommendedMm = 0;
      windowLabel = 'none';
      reasonKey = 'rain_expected_today';
    } else if (rainTomorrow >= 5 || upcoming48hRainMm >= 7) {
      action = 'skip_rain';
      recommendedMm = 0;
      windowLabel = 'none';
      reasonKey = 'rain_expected_tomorrow';
    } else if (
      day.humidityPct >= cropProfile.humidityHoldPct &&
      moistureBalanceMm > -cropProfile.baseDepthMm * 0.9
    ) {
      action = 'hold_humidity';
      recommendedMm = 0;
      windowLabel = 'none';
      reasonKey = 'high_humidity_hold';
    } else if (
      moistureBalanceMm <= -cropProfile.baseDepthMm * 0.55 ||
      (soil === 'sandy' && i === 0 && day.precipMm < 1 && day.humidityPct < 75)
    ) {
      const needsLightOnly =
        day.humidityPct >= cropProfile.humidityHoldPct - 8 || day.tempMaxC <= 22;
      if (needsLightOnly) {
        action = 'light_drip';
        recommendedMm = Math.max(4, Math.round((cropProfile.baseDepthMm * 0.55) / soilProfile.retentionFactor));
        windowLabel = 'morning_early';
        reasonKey = 'moderate_light_drip';
      } else {
        action = 'irrigate';
        recommendedMm = Math.max(6, Math.round(cropProfile.baseDepthMm / soilProfile.retentionFactor));
        windowLabel = 'morning_cool';
        reasonKey = 'dry_warm_full';
      }
      moistureBalanceMm += recommendedMm * soilProfile.retentionFactor;
    } else if (moistureBalanceMm > -cropProfile.baseDepthMm * 0.25) {
      action = 'hold_humidity';
      recommendedMm = 0;
      windowLabel = 'none';
      reasonKey = 'soil_moist_hold';
    } else {
      action = 'light_drip';
      recommendedMm = Math.max(4, Math.round(cropProfile.baseDepthMm * 0.45));
      windowLabel = 'morning_early';
      reasonKey = 'moderate_light_drip';
      moistureBalanceMm += recommendedMm * soilProfile.retentionFactor;
    }

    const litersPerAcre = Math.round(recommendedMm * LITERS_PER_MM_PER_ACRE);
    const baselineLiters = Math.round(baselineMm * LITERS_PER_MM_PER_ACRE);
    const savedLitersPerAcre = Math.max(0, baselineLiters - litersPerAcre);

    if (action === 'skip_rain') rainSkipDays += 1;
    else if (action === 'hold_humidity') humidityHoldDays += 1;
    else irrigateDays += 1;

    totalRecommendedLiters += litersPerAcre;
    totalSavedLiters += savedLitersPerAcre;

    plans.push({
      date: day.date,
      dayIndex: i,
      action,
      recommendedMm,
      baselineMm,
      litersPerAcre,
      savedLitersPerAcre,
      upcoming48hRainMm,
      humidityPct: day.humidityPct,
      tempMaxC: day.tempMaxC,
      windKmh: day.windKmh,
      windowLabel,
      reasonKey,
    });
  }

  const avgHumidityPct = Math.round(humiditySum / days.length);
  const roundedRain = Number(totalFiveDayRainMm.toFixed(1));
  const peakHumidity = Math.max(...days.map((d) => d.humidityPct));

  let humidityAdviceKey: HumidityAdviceKey = 'normal_airflow';
  const humidityActions: IrrigationScheduleSummary['humidityActions'] = ['morning_only'];

  if (roundedRain >= 10 || (roundedRain >= 5 && peakHumidity >= 80)) {
    humidityAdviceKey = 'drain_before_rain';
    humidityActions.unshift('drain_furrows', 'no_overhead');
  } else if (peakHumidity >= 78 || avgHumidityPct >= 74) {
    humidityAdviceKey = 'avoid_overhead_wet';
    humidityActions.unshift('no_overhead', 'space_canopy');
  } else if (avgHumidityPct >= 62) {
    humidityAdviceKey = 'morning_root_zone';
    humidityActions.push('space_canopy');
  }

  const nextIrrigateDay =
    plans.find((p) => p.action === 'irrigate' || p.action === 'light_drip') || null;

  return {
    plans,
    rainSkipDays,
    humidityHoldDays,
    irrigateDays,
    totalRecommendedLiters,
    totalSavedLiters,
    nextIrrigateDay,
    avgHumidityPct,
    totalFiveDayRainMm: roundedRain,
    humidityAdviceKey,
    humidityActions: Array.from(new Set(humidityActions)).slice(0, 3),
  };
}

export function formatLitersShort(liters: number): string {
  if (liters <= 0) return '0 L';
  if (liters >= 100000) return `${(liters / 1000).toFixed(0)}k L`;
  if (liters >= 1000) return `${(liters / 1000).toFixed(1)}k L`;
  return `${Math.round(liters)} L`;
}
