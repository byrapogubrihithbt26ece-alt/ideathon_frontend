import type { Language } from '../data/cropData';

export type FungalRiskLevel = 'low' | 'moderate' | 'high';
export type RainAlertLevel = 'low' | 'moderate' | 'high';
export type WindAlertLevel = 'safe' | 'caution' | 'high';

export interface WeatherLocation {
  id: string;
  label: Record<Language, string>;
  region: string;
  group: 'kathua' | 'regional';
  lat: number;
  lon: number;
}

export interface RawForecastDay {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  humidityPct: number;
  precipMm: number;
  precipProbPct?: number;
  windKmh: number;
  windGustKmh?: number;
  weatherCode: number;
}

export interface FungalRiskAssessment {
  level: FungalRiskLevel;
  score: number; // 0-100 computed index from humidity, rainfall, temp band, wind
  watchKey: 'rust_blight' | 'mildew_spot' | 'low_spore';
  actionKey: 'spray_preventive' | 'monitor_canopy' | 'normal_conditions';
}

export interface RainAlertAssessment {
  level: RainAlertLevel;
  key: 'rain_unlikely' | 'rain_possible' | 'rain_likely';
}

export interface WindAlertAssessment {
  level: WindAlertLevel;
  key: 'wind_calm' | 'wind_drift_caution' | 'wind_high_alert';
}

export interface ForecastDay extends RawForecastDay {
  icon: string;
  conditionKey: 'clear' | 'partly_cloudy' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'storm';
  risk: FungalRiskAssessment;
  rainAlert?: RainAlertAssessment;
  windAlert?: WindAlertAssessment;
}

export interface FiveDaySummary {
  highestRiskDay: ForecastDay | null;
  peakHumidityDay: ForecastDay | null;
  peakRainProbDay: ForecastDay | null;
  maxWindDay: ForecastDay | null;
  totalPrecipMm: number;
  overallLevel: FungalRiskLevel;
  highRiskCount: number;
  rainAlertCount: number;
  windAlertCount: number;
}

export const WEATHER_LOCATIONS: WeatherLocation[] = [
  {
    id: 'kathua',
    label: {
      en: 'Kathua Block, J&K',
      hi: 'कठुआ ब्लॉक, जम्मू-कश्मीर',
      pa: 'ਕਠੂਆ ਬਲਾਕ, ਜੰਮੂ-ਕਸ਼ਮੀਰ',
      doi: 'कठुआ ब्लॉक, जम्मू-कश्मीर',
    },
    region: 'District HQ · Plot 4B',
    group: 'kathua',
    lat: 32.3865,
    lon: 75.518,
  },
  {
    id: 'nagri',
    label: {
      en: 'Nagri Parole, Kathua',
      hi: 'नगरी परोल, कठुआ',
      pa: 'ਨਗਰੀ ਪਰੋਲ, ਕਠੂਆ',
      doi: 'नगरी परोल, कठुआ',
    },
    region: 'Maize Hotspot Cluster',
    group: 'kathua',
    lat: 32.3912,
    lon: 75.5024,
  },
  {
    id: 'barnoti',
    label: {
      en: 'Barnoti, Kathua',
      hi: 'बरनोटी, कठुआ',
      pa: 'ਬਰਨੋਟੀ, ਕਠੂਆ',
      doi: 'बरनोटी, कठुआ',
    },
    region: 'Wind Corridor Cluster',
    group: 'kathua',
    lat: 32.3698,
    lon: 75.5418,
  },
  {
    id: 'hiranagar',
    label: {
      en: 'Hiranagar, Kathua',
      hi: 'हीरानगर, कठुआ',
      pa: 'ਹੀਰਾਨਗਰ, ਕਠੂਆ',
      doi: 'हीरानगर, कठुआ',
    },
    region: 'Clean Wheat Corridor',
    group: 'kathua',
    lat: 32.451,
    lon: 75.2741,
  },
  {
    id: 'lakhanpur',
    label: {
      en: 'Lakhanpur, Kathua',
      hi: 'लखनपुर, कठुआ',
      pa: 'ਲਖਨਪੁਰ, ਕਠੂਆ',
      doi: 'लखनपुर, कठुआ',
    },
    region: 'Ravi Valley Collection Hub',
    group: 'kathua',
    lat: 32.3645,
    lon: 75.6055,
  },
  {
    id: 'ludhiana',
    label: {
      en: 'Ludhiana, Punjab',
      hi: 'लुधियाना, पंजाब',
      pa: 'ਲੁਧਿਆਣਾ, ਪੰਜਾਬ',
      doi: 'लुधियाना, पंजाब',
    },
    region: 'Central Doab Plains',
    group: 'regional',
    lat: 30.901,
    lon: 75.8573,
  },
  {
    id: 'karnal',
    label: {
      en: 'Karnal, Haryana',
      hi: 'करनाल, हरियाणा',
      pa: 'ਕਰਨਾਲ, ਹਰਿਆਣਾ',
      doi: 'करनाल, हरियाणा',
    },
    region: 'Eastern Rice-Wheat Belt',
    group: 'regional',
    lat: 29.6857,
    lon: 76.9905,
  },
];

export function mapWmoCode(
  code: number,
): { icon: string; conditionKey: ForecastDay['conditionKey'] } {
  if (code === 0) return { icon: 'wb_sunny', conditionKey: 'clear' };
  if (code >= 1 && code <= 2) return { icon: 'partly_cloudy_day', conditionKey: 'partly_cloudy' };
  if (code === 3) return { icon: 'cloud', conditionKey: 'overcast' };
  if (code === 45 || code === 48) return { icon: 'foggy', conditionKey: 'fog' };
  if (code >= 51 && code <= 57) return { icon: 'grain', conditionKey: 'drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
    return { icon: 'rainy', conditionKey: 'rain' };
  }
  if (code >= 95) return { icon: 'thunderstorm', conditionKey: 'storm' };
  return { icon: 'partly_cloudy_day', conditionKey: 'partly_cloudy' };
}

/**
 * Computes deterministic fungal spore outbreak risk for maize/wheat/paddy crops
 * using relative humidity, precipitation (leaf wetness), temperature window,
 * and low wind (stagnant canopy moisture).
 */
export function assessFungalRisk(input: {
  tempMaxC: number;
  tempMinC: number;
  humidityPct: number;
  precipMm: number;
  windKmh: number;
}): FungalRiskAssessment {
  const avgTemp = (input.tempMaxC + input.tempMinC) / 2;
  let score = 10;

  // Humidity is the strongest driver of fungal spore germination
  if (input.humidityPct >= 85) score += 45;
  else if (input.humidityPct >= 75) score += 32;
  else if (input.humidityPct >= 65) score += 20;
  else if (input.humidityPct >= 55) score += 10;

  // Rainfall extends leaf-wetness duration
  if (input.precipMm >= 10) score += 25;
  else if (input.precipMm >= 4) score += 18;
  else if (input.precipMm >= 1) score += 10;

  // Moderate warm band (15-30C) favors rust, blight, and downy mildew
  if (avgTemp >= 18 && avgTemp <= 28) score += 15;
  else if (avgTemp >= 13 && avgTemp <= 32) score += 8;

  // Low wind traps humid air inside crop canopy
  if (input.windKmh <= 10) score += 10;
  else if (input.windKmh <= 16) score += 5;

  const clamped = Math.max(0, Math.min(100, Math.round(score)));

  if (clamped >= 70) {
    return {
      level: 'high',
      score: clamped,
      watchKey: 'rust_blight',
      actionKey: 'spray_preventive',
    };
  }
  if (clamped >= 42) {
    return {
      level: 'moderate',
      score: clamped,
      watchKey: 'mildew_spot',
      actionKey: 'monitor_canopy',
    };
  }
  return {
    level: 'low',
    score: clamped,
    watchKey: 'low_spore',
    actionKey: 'normal_conditions',
  };
}

/**
 * Evaluates agricultural rainfall probability and volume risk for field spraying,
 * fertilizer application, and drainage readiness.
 */
export function assessRainAlert(input: {
  precipProbPct: number;
  precipMm: number;
}): RainAlertAssessment {
  if (input.precipProbPct >= 65 || input.precipMm >= 5) {
    return { level: 'high', key: 'rain_likely' };
  }
  if (input.precipProbPct >= 35 || input.precipMm >= 1) {
    return { level: 'moderate', key: 'rain_possible' };
  }
  return { level: 'low', key: 'rain_unlikely' };
}

/**
 * Evaluates sustained wind speed and gust risk for spray drift, crop lodging,
 * and safe residue baling/harvesting.
 */
export function assessWindAlert(input: {
  windKmh: number;
  windGustKmh: number;
}): WindAlertAssessment {
  if (input.windKmh >= 28 || input.windGustKmh >= 40) {
    return { level: 'high', key: 'wind_high_alert' };
  }
  if (input.windKmh >= 18 || input.windGustKmh >= 28) {
    return { level: 'caution', key: 'wind_drift_caution' };
  }
  return { level: 'safe', key: 'wind_calm' };
}

export function parseOpenMeteoDaily(payload: unknown): ForecastDay[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid forecast response.');
  }
  const daily = (payload as { daily?: Record<string, unknown[]> }).daily;
  if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
    throw new Error('Forecast payload missing daily entries.');
  }

  const times = daily.time;
  const maxArr = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max : [];
  const minArr = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min : [];
  const humArr = Array.isArray(daily.relative_humidity_2m_mean)
    ? daily.relative_humidity_2m_mean
    : Array.isArray(daily.relative_humidity_2m_max)
      ? daily.relative_humidity_2m_max
      : [];
  const precArr = Array.isArray(daily.precipitation_sum) ? daily.precipitation_sum : [];
  const probArr = Array.isArray(daily.precipitation_probability_max)
    ? daily.precipitation_probability_max
    : [];
  const windArr = Array.isArray(daily.wind_speed_10m_max) ? daily.wind_speed_10m_max : [];
  const gustArr = Array.isArray(daily.wind_gusts_10m_max) ? daily.wind_gusts_10m_max : [];
  const codeArr = Array.isArray(daily.weather_code) ? daily.weather_code : [];

  const days: ForecastDay[] = [];
  const limit = Math.min(5, times.length);

  for (let i = 0; i < limit; i += 1) {
    const date = String(times[i]);
    const tempMaxC = Number.isFinite(Number(maxArr[i])) ? Math.round(Number(maxArr[i])) : 28;
    const tempMinC = Number.isFinite(Number(minArr[i])) ? Math.round(Number(minArr[i])) : 16;
    const humidityPct = Number.isFinite(Number(humArr[i]))
      ? Math.max(5, Math.min(100, Math.round(Number(humArr[i]))))
      : 60;
    const precipMm = Number.isFinite(Number(precArr[i]))
      ? Math.max(0, Number(Number(precArr[i]).toFixed(1)))
      : 0;
    const precipProbPct = Number.isFinite(Number(probArr[i]))
      ? Math.max(0, Math.min(100, Math.round(Number(probArr[i]))))
      : precipMm >= 4
        ? 70
        : precipMm >= 1
          ? 40
          : 10;
    const windKmh = Number.isFinite(Number(windArr[i]))
      ? Math.max(0, Math.round(Number(windArr[i])))
      : 10;
    const windGustKmh = Number.isFinite(Number(gustArr[i]))
      ? Math.max(windKmh, Math.round(Number(gustArr[i])))
      : windKmh;
    const weatherCode = Number.isFinite(Number(codeArr[i])) ? Number(codeArr[i]) : 1;

    const { icon, conditionKey } = mapWmoCode(weatherCode);
    const risk = assessFungalRisk({
      tempMaxC,
      tempMinC,
      humidityPct,
      precipMm,
      windKmh,
    });
    const rainAlert = assessRainAlert({ precipProbPct, precipMm });
    const windAlert = assessWindAlert({ windKmh, windGustKmh });

    days.push({
      date,
      tempMaxC,
      tempMinC,
      humidityPct,
      precipMm,
      precipProbPct,
      windKmh,
      windGustKmh,
      weatherCode,
      icon,
      conditionKey,
      risk,
      rainAlert,
      windAlert,
    });
  }

  return days;
}

export function summarizeFiveDayWindow(days: ForecastDay[]): FiveDaySummary {
  if (days.length === 0) {
    return {
      highestRiskDay: null,
      peakHumidityDay: null,
      peakRainProbDay: null,
      maxWindDay: null,
      totalPrecipMm: 0,
      overallLevel: 'low',
      highRiskCount: 0,
      rainAlertCount: 0,
      windAlertCount: 0,
    };
  }

  let highestRiskDay = days[0];
  let peakHumidityDay = days[0];
  let peakRainProbDay = days[0];
  let maxWindDay = days[0];
  let totalPrecipMm = 0;
  let highRiskCount = 0;
  let rainAlertCount = 0;
  let windAlertCount = 0;

  for (const day of days) {
    const prob = day.precipProbPct ?? 0;
    const peakProb = peakRainProbDay.precipProbPct ?? 0;
    const gust = day.windGustKmh ?? day.windKmh;
    const maxGust = maxWindDay.windGustKmh ?? maxWindDay.windKmh;
    const rAlert = day.rainAlert ?? assessRainAlert({ precipProbPct: prob, precipMm: day.precipMm });
    const wAlert = day.windAlert ?? assessWindAlert({ windKmh: day.windKmh, windGustKmh: gust });

    if (day.risk.score > highestRiskDay.risk.score) highestRiskDay = day;
    if (day.humidityPct > peakHumidityDay.humidityPct) peakHumidityDay = day;
    if (prob > peakProb || (prob === peakProb && day.precipMm > peakRainProbDay.precipMm)) {
      peakRainProbDay = day;
    }
    if (day.windKmh > maxWindDay.windKmh || (day.windKmh === maxWindDay.windKmh && gust > maxGust)) {
      maxWindDay = day;
    }
    totalPrecipMm += day.precipMm;
    if (day.risk.level === 'high') highRiskCount += 1;
    if (rAlert.level !== 'low') rainAlertCount += 1;
    if (wAlert.level !== 'safe') windAlertCount += 1;
  }

  const overallLevel: FungalRiskLevel =
    highRiskCount > 0
      ? 'high'
      : days.some((d) => d.risk.level === 'moderate')
        ? 'moderate'
        : 'low';

  return {
    highestRiskDay,
    peakHumidityDay,
    peakRainProbDay,
    maxWindDay,
    totalPrecipMm: Number(totalPrecipMm.toFixed(1)),
    overallLevel,
    highRiskCount,
    rainAlertCount,
    windAlertCount,
  };
}

export function formatForecastDayLabel(
  dateIso: string,
  language: Language,
  index: number,
): string {
  if (index === 0) {
    if (language === 'hi' || language === 'doi') return 'आज';
    if (language === 'pa') return 'ਅੱਜ';
    return 'Today';
  }
  const parsed = new Date(`${dateIso}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateIso;
  const locale = language === 'pa' ? 'pa-IN' : language === 'hi' || language === 'doi' ? 'hi-IN' : 'en-IN';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
    }).format(parsed);
  } catch {
    return dateIso;
  }
}

export function getLocationById(id: string): WeatherLocation {
  return WEATHER_LOCATIONS.find((l) => l.id === id) || WEATHER_LOCATIONS[0];
}
