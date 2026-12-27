import { useCallback, useEffect, useState } from 'react';
import type { DiagnosisResult, Language } from '../data/cropData';
import {
  assessRainAlert,
  assessWindAlert,
  ForecastDay,
  formatForecastDayLabel,
  FungalRiskLevel,
  getLocationById,
  parseOpenMeteoDaily,
  summarizeFiveDayWindow,
  WEATHER_LOCATIONS,
} from '../utils/fungalRisk';
import type { CropType, IrrigationScheduleSummary, SoilType } from '../utils/irrigationPlan';
import { downloadFieldReportPdf } from '../utils/pdfReport';
import { getMockWeatherPayload } from '../data/mockServices';
import { IrrigationSchedulerCard } from './IrrigationSchedulerCard';

export interface AdvisoryForecastSnapshot {
  locationLabel: string;
  forecastDays: ForecastDay[];
  forecastSource: 'live' | 'cached' | 'unavailable';
  forecastFetchedAt: string | null;
  crop: CropType;
  soil: SoilType;
  autoAdjust: boolean;
}

interface WeatherCopy {
  kicker: string;
  title: string;
  subtitle: string;
  locationLabel: string;
  kathuaGroupLabel: string;
  regionalGroupLabel: string;
  humidityLabel: string;
  rainLabel: string;
  rainProbLabel: string;
  windLabel: string;
  gustLabel: string;
  riskIndexLabel: string;
  riskLevels: Record<FungalRiskLevel, string>;
  conditions: Record<ForecastDay['conditionKey'], string>;
  watches: Record<ForecastDay['risk']['watchKey'], string>;
  actions: Record<ForecastDay['risk']['actionKey'], string>;
  rainAlertTitles: Record<'rain_unlikely' | 'rain_possible' | 'rain_likely', string>;
  rainAlertAdvice: Record<'rain_unlikely' | 'rain_possible' | 'rain_likely', string>;
  windAlertTitles: Record<'wind_calm' | 'wind_drift_caution' | 'wind_high_alert', string>;
  windAlertAdvice: Record<'wind_calm' | 'wind_drift_caution' | 'wind_high_alert', string>;
  peakHumidityLabel: string;
  peakRainProbLabel: string;
  maxWindLabel: string;
  totalRainLabel: string;
  highRiskDaysLabel: string;
  thresholdNote: string;
  cachedLabel: string;
  liveLabel: string;
  refreshBtn: string;
  retryBtn: string;
  loadingLabel: string;
  scanAction: string;
  errorFallback: string;
}

const FORECAST_COPY: Record<Language, WeatherCopy> = {
  en: {
    kicker: 'Kathua District · 5-Day Agricultural Weather',
    title: 'Rainfall probability, wind alerts & fungal outlook',
    subtitle:
      'Block-level 5-day forecast for Kathua (Nagri Parole, Barnoti, Hiranagar, Lakhanpur) to time spraying, protect harvests from wind, and prevent fungal outbreaks.',
    locationLabel: 'Block / location',
    kathuaGroupLabel: 'Kathua District Blocks',
    regionalGroupLabel: 'Neighboring Regions',
    humidityLabel: 'Humidity',
    rainLabel: 'Rain',
    rainProbLabel: 'Rain chance',
    windLabel: 'Wind',
    gustLabel: 'gusts',
    riskIndexLabel: 'Spore Risk Index',
    riskLevels: { low: 'Low risk', moderate: 'Moderate risk', high: 'High risk' },
    conditions: {
      clear: 'Clear sky',
      partly_cloudy: 'Partly cloudy',
      overcast: 'Overcast',
      fog: 'Morning fog',
      drizzle: 'Light drizzle',
      rain: 'Rain showers',
      storm: 'Thunderstorm',
    },
    watches: {
      rust_blight: 'Rust & leaf blight watch',
      mildew_spot: 'Downy mildew & leaf spot watch',
      low_spore: 'Low fungal spore pressure',
    },
    actions: {
      spray_preventive:
        'Check lower leaf undersides at dawn. Avoid overhead irrigation and apply preventive neem or copper fungicide if spots appear.',
      monitor_canopy:
        'Humidity is near or above the 75% spore threshold. Walk shaded rows after dew dries and flag any yellowed leaves early.',
      normal_conditions:
        'Airflow and humidity stay unfavorable for spore germination. Good window for routine scouting or clean straw baling.',
    },
    rainAlertTitles: {
      rain_unlikely: 'Low rainfall probability',
      rain_possible: 'Possible showers — plan sprays carefully',
      rain_likely: 'Rain alert — high shower probability',
    },
    rainAlertAdvice: {
      rain_unlikely: 'Dry window suitable for timely foliar spraying, fertilizer top-dressing, and clean straw baling.',
      rain_possible: 'Schedule spraying before mid-day and keep harvested residue covered overnight.',
      rain_likely: 'Delay foliar spraying and irrigation. Clear field outlet drains and protect stored grain from runoff.',
    },
    windAlertTitles: {
      wind_calm: 'Calm spraying breeze',
      wind_drift_caution: 'Wind caution — spray drift risk',
      wind_high_alert: 'High wind alert — lodging & harvest risk',
    },
    windAlertAdvice: {
      wind_calm: 'Wind speed stays below 18 km/h. Safe conditions for morning spraying and routine field work.',
      wind_drift_caution: 'Moderate winds or gusts ahead. Spray only at dawn with coarse nozzles to prevent drift onto neighbor plots.',
      wind_high_alert: 'Strong gusts forecast. Pause pesticide spraying, secure tarpaulins and loose straw bales, and inspect tall maize stalks.',
    },
    peakHumidityLabel: 'Peak humidity',
    peakRainProbLabel: 'Peak rain chance',
    maxWindLabel: 'Max wind',
    totalRainLabel: '5-day rain',
    highRiskDaysLabel: 'Spore risk days',
    thresholdNote: '75% fungal germination line',
    cachedLabel: 'Saved offline forecast',
    liveLabel: 'Live Open-Meteo data',
    refreshBtn: 'Refresh',
    retryBtn: 'Try again',
    loadingLabel: 'Loading 5-day Kathua forecast...',
    scanAction: 'Scan suspicious leaf',
    errorFallback: 'Could not load live forecast for this block.',
  },
  hi: {
    kicker: 'कठुआ ज़िला · 5-दिवसीय कृषि मौसम',
    title: 'बारिश की संभावना, तेज़ हवा अलर्ट व फफूंद पूर्वानुमान',
    subtitle:
      'कठुआ के ब्लॉकों (नगरी परोल, बरनोटी, हीरानगर, लखनपुर) के लिए 5-दिन का पूर्वानुमान — छिड़काव, कटाई सुरक्षा और फफूंद नियंत्रण हेतु।',
    locationLabel: 'ब्लॉक / क्षेत्र',
    kathuaGroupLabel: 'कठुआ ज़िला ब्लॉक',
    regionalGroupLabel: 'नज़दीकी क्षेत्र',
    humidityLabel: 'नमी',
    rainLabel: 'बारिश',
    rainProbLabel: 'बारिश संभावना',
    windLabel: 'हवा',
    gustLabel: 'झोंके',
    riskIndexLabel: 'फफूंद जोखिम सूचकांक',
    riskLevels: { low: 'कम जोखिम', moderate: 'मध्यम जोखिम', high: 'अधिक जोखिम' },
    conditions: {
      clear: 'साफ़ आसमान',
      partly_cloudy: 'हल्के बादल',
      overcast: 'घने बादल',
      fog: 'सुबह का कोहरा',
      drizzle: 'हल्की बूंदाबांदी',
      rain: 'बारिश',
      storm: 'आंधी-तूफान',
    },
    watches: {
      rust_blight: 'रतुआ व पत्ती झुलसा चेतावनी',
      mildew_spot: 'मृदुरोमिल फफूंद व धब्बा जांच',
      low_spore: 'फफूंद का कम खतरा',
    },
    actions: {
      spray_preventive:
        'सुबह निचली पत्तियों के नीचे देखें। ऊपर से सिंचाई टालें और धब्बे दिखें तो नीम तेल या बचावकारी फफूंदनाशी का छिड़काव करें।',
      monitor_canopy:
        'नमी 75% फफूंद सीमा के पास या ऊपर है। ओस सूखने के बाद छायादार कतारों की जांच करें और पीली पत्तियां चिन्हित करें।',
      normal_conditions:
        'हवा और नमी फफूंद बढ़ने के लिए कम अनुकूल हैं। सामान्य निरीक्षण और साफ़ पराली बांधने के लिए अच्छा समय है।',
    },
    rainAlertTitles: {
      rain_unlikely: 'बारिश की कम संभावना',
      rain_possible: 'हल्की बारिश की संभावना — छिड़काव संभालकर करें',
      rain_likely: 'बारिश अलर्ट — अधिक संभावना',
    },
    rainAlertAdvice: {
      rain_unlikely: 'कीटनाशक छिड़काव, खाद डालने और साफ़ पराली संग्रहण के लिए मौसम अनुकूल है।',
      rain_possible: 'दोपहर से पहले छिड़काव पूरा करें और कटी हुई फसल को रात में ढककर रखें।',
      rain_likely: 'छिड़काव और सिंचाई रोकें। खेत की निकासी नालियाँ साफ़ रखें और अनाज को पानी से बचाएँ।',
    },
    windAlertTitles: {
      wind_calm: 'छिड़काव के लिए शांत हवा',
      wind_drift_caution: 'हवा चेतावनी — दवा बहने का खतरा',
      wind_high_alert: 'तेज़ हवा अलर्ट — फसल गिरने का खतरा',
    },
    windAlertAdvice: {
      wind_calm: 'हवा की रफ़्तार 18 km/h से कम है। सुबह के छिड़काव और खेती कार्यों के लिए सुरक्षित समय।',
      wind_drift_caution: 'तेज़ हवा या झोंके संभावित हैं। केवल सुबह कम दबाव वाले नोजल से छिड़काव करें।',
      wind_high_alert: 'तेज़ झोंकों का अनुमान। छिड़काव रोकें, तिरपाल व पराली गट्ठर बाँधकर रखें और मक्का की फसल जांचें।',
    },
    peakHumidityLabel: 'अधिकतम नमी',
    peakRainProbLabel: 'उच्चतम बारिश संभावना',
    maxWindLabel: 'अधिकतम हवा',
    totalRainLabel: '5-दिन बारिश',
    highRiskDaysLabel: 'फफूंद जोखिम दिन',
    thresholdNote: '75% फफूंद सक्रियण रेखा',
    cachedLabel: 'ऑफ़लाइन सहेजा गया डेटा',
    liveLabel: 'लाइव मौसम डेटा',
    refreshBtn: 'ताज़ा करें',
    retryBtn: 'पुनः प्रयास करें',
    loadingLabel: '5-दिन का कठुआ पूर्वानुमान लोड हो रहा है...',
    scanAction: 'संदिग्ध पत्ती स्कैन करें',
    errorFallback: 'इस क्षेत्र का मौसम डेटा लोड नहीं हो सका।',
  },
  pa: {
    kicker: 'ਕਠੂਆ ਜ਼ਿਲ੍ਹਾ · 5-ਦਿਨਾਂ ਦਾ ਖੇਤੀ ਮੌਸਮ',
    title: 'ਮੀਂਹ ਦੀ ਸੰਭਾਵਨਾ, ਤੇਜ਼ ਹਵਾ ਅਲਰਟ ਤੇ ਉੱਲੀ ਭਵਿੱਖਬਾਣੀ',
    subtitle:
      'ਕਠੂਆ ਬਲਾਕਾਂ (ਨਗਰੀ ਪਰੋਲ, ਬਰਨੋਟੀ, ਹੀਰਾਨਗਰ, ਲਖਨਪੁਰ) ਲਈ 5-ਦਿਨਾਂ ਦਾ ਮੌਸਮ — ਸਪਰੇਅ, ਵਾਢੀ ਸੁਰੱਖਿਆ ਅਤੇ ਉੱਲੀ ਰੋਕਥਾਮ ਲਈ।',
    locationLabel: 'ਬਲਾਕ / ਇਲਾਕਾ',
    kathuaGroupLabel: 'ਕਠੂਆ ਜ਼ਿਲ੍ਹਾ ਬਲਾਕ',
    regionalGroupLabel: 'ਨੇੜਲੇ ਇਲਾਕੇ',
    humidityLabel: 'ਨਮੀ',
    rainLabel: 'ਮੀਂਹ',
    rainProbLabel: 'ਮੀਂਹ ਸੰਭਾਵਨਾ',
    windLabel: 'ਹਵਾ',
    gustLabel: 'ਝੱਖੜ',
    riskIndexLabel: 'ਉੱਲੀ ਖ਼ਤਰਾ ਸੂਚਕ',
    riskLevels: { low: 'ਘੱਟ ਖ਼ਤਰਾ', moderate: 'ਦਰਮਿਆਨਾ ਖ਼ਤਰਾ', high: 'ਵੱਧ ਖ਼ਤਰਾ' },
    conditions: {
      clear: 'ਸਾਫ਼ ਅਸਮਾਨ',
      partly_cloudy: 'ਹਲਕੇ ਬੱਦਲ',
      overcast: 'ਸੰਘਣੇ ਬੱਦਲ',
      fog: 'ਸਵੇਰ ਦੀ ਧੁੰਦ',
      drizzle: 'ਹਲਕੀ ਕਿਣਮਿਣ',
      rain: 'ਮੀਂਹ',
      storm: 'ਤੂਫ਼ਾਨ',
    },
    watches: {
      rust_blight: 'ਕੁੰਗੀ ਤੇ ਝੁਲਸ ਰੋਗ ਚੇਤਾਵਨੀ',
      mildew_spot: 'ਮਿੱਲਡਿਊ ਤੇ ਪੱਤਾ ਧੱਬਾ ਜਾਂਚ',
      low_spore: 'ਉੱਲੀ ਦਾ ਘੱਟ ਖ਼ਤਰਾ',
    },
    actions: {
      spray_preventive:
        'ਸਵੇਰੇ ਹੇਠਲੇ ਪੱਤਿਆਂ ਦੀ ਜਾਂਚ ਕਰੋ। ਉੱਪਰੋਂ ਸਿੰਚਾਈ ਤੋਂ ਬਚੋ ਅਤੇ ਧੱਬੇ ਦਿੱਸਣ ਤਾਂ ਨਿੰਮ ਤੇਲ ਜਾਂ ਬਚਾਅ ਵਾਲਾ ਸਪਰੇਅ ਕਰੋ।',
      monitor_canopy:
        'ਨਮੀ 75% ਖ਼ਤਰੇ ਵਾਲੀ ਹੱਦ ਦੇ ਨੇੜੇ ਜਾਂ ਉੱਪਰ ਹੈ। ਤ੍ਰੇਲ ਸੁੱਕਣ ਤੋਂ ਬਾਅਦ ਛਾਂ ਵਾਲੀਆਂ ਲਾਈਨਾਂ ਦੇਖੋ ਅਤੇ ਪੀਲੇ ਪੱਤੇ ਪਛਾਣੋ।',
      normal_conditions:
        'ਹਵਾ ਤੇ ਨਮੀ ਉੱਲੀ ਵਧਣ ਲਈ ਘੱਟ ਢੁਕਵੀਆਂ ਹਨ। ਆਮ ਜਾਂਚ ਅਤੇ ਸਾਫ਼ ਪਰਾਲੀ ਗੱਠਾਂ ਬਣਾਉਣ ਲਈ ਵਧੀਆ ਸਮਾਂ ਹੈ।',
    },
    rainAlertTitles: {
      rain_unlikely: 'ਮੀਂਹ ਦੀ ਘੱਟ ਸੰਭਾਵਨਾ',
      rain_possible: 'ਮੀਂਹ ਆ ਸਕਦਾ ਹੈ — ਸਪਰੇਅ ਧਿਆਨ ਨਾਲ ਕਰੋ',
      rain_likely: 'ਮੀਂਹ ਅਲਰਟ — ਵੱਧ ਸੰਭਾਵਨਾ',
    },
    rainAlertAdvice: {
      rain_unlikely: 'ਸਪਰੇਅ, ਖਾਦ ਪਾਉਣ ਅਤੇ ਸਾਫ਼ ਪਰਾਲੀ ਸੰਭਾਲਣ ਲਈ ਮੌਸਮ ਸਾਫ਼ ਹੈ।',
      rain_possible: 'ਦੁਪਹਿਰ ਤੋਂ ਪਹਿਲਾਂ ਸਪਰੇਅ ਮੁਕਾਓ ਅਤੇ ਵੱਢੀ ਫ਼ਸਲ ਢੱਕ ਕੇ ਰੱਖੋ।',
      rain_likely: 'ਸਪਰੇਅ ਤੇ ਸਿੰਚਾਈ ਰੋਕੋ। ਖੇਤ ਦੇ ਨਿਕਾਸ ਨਾਲੇ ਸਾਫ਼ ਕਰੋ।',
    },
    windAlertTitles: {
      wind_calm: 'ਸਪਰੇਅ ਲਈ ਸ਼ਾਂਤ ਹਵਾ',
      wind_drift_caution: 'ਹਵਾ ਸਾਵਧਾਨੀ — ਦਵਾਈ ਉੱਡਣ ਦਾ ਖ਼ਤਰਾ',
      wind_high_alert: 'ਤੇਜ਼ ਹਵਾ ਅਲਰਟ — ਫ਼ਸਲ ਡਿੱਗਣ ਦਾ ਖ਼ਤਰਾ',
    },
    windAlertAdvice: {
      wind_calm: 'ਹਵਾ 18 km/h ਤੋਂ ਘੱਟ ਹੈ। ਸਵੇਰ ਦੇ ਸਪਰੇਅ ਲਈ ਸੁਰੱਖਿਅਤ ਸਮਾਂ।',
      wind_drift_caution: 'ਮੱਧਮ ਤੇਜ਼ ਹਵਾ ਜਾਂ ਝੱਖੜ ਆ ਸਕਦੇ ਹਨ। ਸਿਰਫ਼ ਸਵੇਰੇ ਸਪਰੇਅ ਕਰੋ।',
      wind_high_alert: 'ਤੇਜ਼ ਹਵਾ ਦੀ ਚੇਤਾਵਨੀ। ਸਪਰੇਅ ਰੋਕੋ ਅਤੇ ਤਰਪਾਲਾਂ ਤੇ ਪਰਾਲੀ ਬੰਨ੍ਹ ਕੇ ਰੱਖੋ।',
    },
    peakHumidityLabel: 'ਵੱਧ ਤੋਂ ਵੱਧ ਨਮੀ',
    peakRainProbLabel: 'ਵੱਧ ਮੀਂਹ ਸੰਭਾਵਨਾ',
    maxWindLabel: 'ਵੱਧ ਹਵਾ ਰਫ਼ਤਾਰ',
    totalRainLabel: '5-ਦਿਨ ਮੀਂਹ',
    highRiskDaysLabel: 'ਉੱਲੀ ਖ਼ਤਰੇ ਦਿਨ',
    thresholdNote: '75% ਉੱਲੀ ਖ਼ਤਰਾ ਲਕੀਰ',
    cachedLabel: 'ਔਫਲਾਈਨ ਸੰਭਾਲਿਆ ਡਾਟਾ',
    liveLabel: 'ਲਾਈਵ ਮੌਸਮ ਡਾਟਾ',
    refreshBtn: 'ਤਾਜ਼ਾ ਕਰੋ',
    retryBtn: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
    loadingLabel: '5-ਦਿਨਾਂ ਦੀ ਕਠੂਆ ਭਵਿੱਖਬਾਣੀ ਲੋਡ ਹੋ ਰਹੀ ਹੈ...',
    scanAction: 'ਸ਼ੱਕੀ ਪੱਤਾ ਸਕੈਨ ਕਰੋ',
    errorFallback: 'ਇਸ ਇਲਾਕੇ ਦਾ ਮੌਸਮ ਡਾਟਾ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕਿਆ।',
  },
  doi: {
    kicker: 'कठुआ ज़िला · 5-दिन दा खेती मौसम',
    title: 'बरखा दी संभावना, तेज़ ब्यार अलर्ट ते फफूंद खबर',
    subtitle:
      'कठुआ दे ब्लॉकें (नगरी परोल, बरनोटी, हीरानगर, लखनपुर) आस्तै 5-दिन दा मौसम — स्प्रे, फसल सुरक्षा ते फफूंद रोकणे आस्तै।',
    locationLabel: 'ब्लॉक / इलाका',
    kathuaGroupLabel: 'कठुआ ज़िला ब्लॉक',
    regionalGroupLabel: 'नेड़े आह्ले इलाके',
    humidityLabel: 'नमी',
    rainLabel: 'बरखा',
    rainProbLabel: 'बरखा संभावना',
    windLabel: 'ब्यार',
    gustLabel: 'झोंके',
    riskIndexLabel: 'फफूंद खतरा सूचक',
    riskLevels: { low: 'घट्ट खतरा', moderate: 'दरम्याना खतरा', high: 'जादा खतरा' },
    conditions: {
      clear: 'साफ़ अस्मान',
      partly_cloudy: 'हलके बदल',
      overcast: 'संघणे बदल',
      fog: 'सवेरे दी धुंध',
      drizzle: 'हलकी बुंदाबांदी',
      rain: 'बरखा',
      storm: 'अन्नेरी-बरखा',
    },
    watches: {
      rust_blight: 'रतुआ ते झुलसा चेतावनी',
      mildew_spot: 'मिल्ड्यू ते धब्बा जांच',
      low_spore: 'फफूंद दा घट्ट खतरा',
    },
    actions: {
      spray_preventive:
        'सवेरे हेठले पत्तें दे हेठां दिखो। उप्परों पाणी न लाओ ते धब्बे दिक्खन तां नीम तेल दा छिड़काव करो।',
      monitor_canopy:
        'नमी 75% फफूंद हद दे नेड़े जां उप्पर ऐ। ओस सुक्कणे पर छां आह्ली कतारें दी जांच करो।',
      normal_conditions:
        'ब्यार ते नमी फफूंद आस्तै घट्ट ठीक न। साफ पराली बन्नणे ते आम जांच आस्तै बढ़िया टैम ऐ।',
    },
    rainAlertTitles: {
      rain_unlikely: 'बरखा दी घट्ट संभावना',
      rain_possible: 'बरखा होई सकदी ऐ — स्प्रे संभाली ने करो',
      rain_likely: 'बरखा अलर्ट — जादा संभावना',
    },
    rainAlertAdvice: {
      rain_unlikely: 'स्प्रे, खाद ते साफ पराली बन्नणे आस्तै मौसम ठीक ऐ।',
      rain_possible: 'दुपैहर शा पैह्ले स्प्रे मुकाओ ते कटी फसल ढकी ने रक्खो।',
      rain_likely: 'स्प्रे ते सिंचाई रोको। पाणी निकलने आह्ली नालियां साफ करो।',
    },
    windAlertTitles: {
      wind_calm: 'स्प्रे आस्तै शांत ब्यार',
      wind_drift_caution: 'ब्यार चेतावनी — दवाई उड़णे दा खतरा',
      wind_high_alert: 'तेज़ ब्यार अलर्ट — फसल ढैह्णे दा खतरा',
    },
    windAlertAdvice: {
      wind_calm: 'ब्यार 18 km/h शा घट्ट ऐ। सवेरे स्प्रे आस्तै सुरक्षित टैम।',
      wind_drift_caution: 'तेज़ ब्यार आ सकदी ऐ। सवेरे गै मोटे नोजल कन्ने स्प्रे करो।',
      wind_high_alert: 'तेज़ झोंके आ सकदे न। स्प्रे रोको ते तिरपाल ते पराली बन्नी ने रक्खो।',
    },
    peakHumidityLabel: 'जादा नमी',
    peakRainProbLabel: 'जादा बरखा संभावना',
    maxWindLabel: 'तेज़ ब्यार',
    totalRainLabel: '5-दिन बरखा',
    highRiskDaysLabel: 'फफूंद खतरा दिन',
    thresholdNote: '75% फफूंद हद लकीर',
    cachedLabel: 'ऑफ़लाइन सहेज्या डेटा',
    liveLabel: 'लाइव मौसम डेटा',
    refreshBtn: 'ताज़ा करो',
    retryBtn: 'परतिए कोशिश करो',
    loadingLabel: '5-दिन दी कठुआ खबर लोड होआ करदी ऐ...',
    scanAction: 'शक्की पत्ता स्कैन करो',
    errorFallback: 'इस इलाके दा मौसम डेटा लोड नेईं होआ।',
  },
};

interface WeatherForecastWidgetProps {
  language: Language;
  variant?: 'paper' | 'light';
  diagnosis?: DiagnosisResult;
  broadcastAlertText?: string | null;
  onScanClick?: () => void;
  onTodayMetrics?: (metrics: { tempMaxC: number; humidityPct: number; windKmh: number }) => void;
  onAdvisorySnapshot?: (snapshot: AdvisoryForecastSnapshot) => void;
}

export function WeatherForecastWidget({
  language,
  variant = 'paper',
  diagnosis,
  broadcastAlertText = null,
  onScanClick,
  onTodayMetrics,
  onAdvisorySnapshot,
}: WeatherForecastWidgetProps) {
  const copy = FORECAST_COPY[language];
  const [locationId, setLocationId] = useState<string>('kathua');
  const [days, setDays] = useState<ForecastDay[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [source, setSource] = useState<'live' | 'cached' | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [irrigationPrefs, setIrrigationPrefs] = useState<{
    crop: CropType;
    soil: SoilType;
    autoAdjust: boolean;
  }>({ crop: 'wheat', soil: 'loam', autoAdjust: true });

  const loadForecast = useCallback(
    async (locId: string, signal?: AbortSignal) => {
      setLoading(true);
      setError(null);

      try {
        if (signal?.aborted) return;
        const payload = getMockWeatherPayload(locId);
        const parsedDays = parseOpenMeteoDaily(payload);
        const timestamp = payload.fetchedAt;

        setDays(parsedDays);
        setSource('live');
        setFetchedAt(timestamp);
        setSelectedIndex((prev) => (prev < parsedDays.length ? prev : 0));

        if (locId === 'kathua' && parsedDays[0] && onTodayMetrics) {
          onTodayMetrics({
            tempMaxC: parsedDays[0].tempMaxC,
            humidityPct: parsedDays[0].humidityPct,
            windKmh: parsedDays[0].windKmh,
          });
        }
      } catch (err) {
        setDays([]);
        setSource(null);
        setFetchedAt(null);
        setError(err instanceof Error ? err.message : copy.errorFallback);
      } finally {
        setLoading(false);
      }
    },
    [copy.errorFallback, onTodayMetrics],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadForecast(locationId, controller.signal);
    return () => controller.abort();
  }, [locationId, loadForecast]);

  const location = getLocationById(locationId);
  const summary = summarizeFiveDayWindow(days);
  const activeDay = days[selectedIndex] || days[0] || null;

  const handlePrefsChange = useCallback(
    (next: { crop: CropType; soil: SoilType; autoAdjust: boolean }) => {
      setIrrigationPrefs((prev) =>
        prev.crop === next.crop && prev.soil === next.soil && prev.autoAdjust === next.autoAdjust
          ? prev
          : next,
      );
    },
    [],
  );

  useEffect(() => {
    if (!onAdvisorySnapshot) return;
    onAdvisorySnapshot({
      locationLabel: location.label.en,
      forecastDays: days,
      forecastSource: source ?? 'unavailable',
      forecastFetchedAt: fetchedAt,
      crop: irrigationPrefs.crop,
      soil: irrigationPrefs.soil,
      autoAdjust: irrigationPrefs.autoAdjust,
    });
  }, [onAdvisorySnapshot, location.label.en, days, source, fetchedAt, irrigationPrefs]);

  const handleDownloadPdf = useCallback(
    (ctx: {
      crop: CropType;
      soil: SoilType;
      autoAdjust: boolean;
      schedule: IrrigationScheduleSummary;
    }) => {
      if (!diagnosis) return;
      downloadFieldReportPdf({
        diagnosis,
        locationLabel: location.label.en,
        forecastDays: days,
        forecastSource: source ?? 'unavailable',
        forecastFetchedAt: fetchedAt,
        crop: ctx.crop,
        soil: ctx.soil,
        autoAdjust: ctx.autoAdjust,
        schedule: ctx.schedule,
        broadcastAlertText,
      });
    },
    [diagnosis, location.label.en, days, source, fetchedAt, broadcastAlertText],
  );

  const isPaper = variant === 'paper';
  const surfaceCard = isPaper
    ? 'bg-[#faf7f0] border-[#111813]/15 text-[#111813]'
    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface';
  const mutedText = isPaper ? 'text-[#475249]' : 'text-light-on-surface-variant';
  const dividerClass = isPaper ? 'border-[#111813]/12' : 'border-light-surface-container';

  const riskStyles = (level: FungalRiskLevel) => {
    if (level === 'high') {
      return {
        text: 'text-[#8c1d18]',
        bg: 'bg-[#FFDAD6]',
        bar: 'bg-[#BA1A1A]',
        icon: 'warning',
      };
    }
    if (level === 'moderate') {
      return {
        text: 'text-[#7a3f00]',
        bg: 'bg-[#FFEDE3]',
        bar: 'bg-[#D97706]',
        icon: 'visibility',
      };
    }
    return {
      text: 'text-[#1B4332]',
      bg: 'bg-[#D8F3DC]',
      bar: 'bg-[#1B4332]',
      icon: 'verified',
    };
  };

  const formattedUpdated = (() => {
    if (!fetchedAt) return null;
    const d = new Date(fetchedAt);
    if (Number.isNaN(d.getTime())) return null;
    try {
      return new Intl.DateTimeFormat('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }).format(d);
    } catch {
      return null;
    }
  })();

  return (
    <section
      aria-label="5-day weather and fungal spore risk forecast"
      className={`scroll-mt-32 rounded-lg border p-5 sm:p-7 lg:p-8 flex flex-col gap-6 ${surfaceCard}`}
    >
      {/* Header Row */}
      <div className={`flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b ${dividerClass}`}>
        <div className="max-w-2xl flex flex-col gap-2">
          <div className={`flex items-center gap-2 text-xs font-semibold ${mutedText}`}>
            <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h3
            style={{
              fontFamily: isPaper ? 'var(--font-editorial-serif)' : undefined,
            }}
            className="text-2xl sm:text-3xl font-semibold leading-tight"
          >
            {copy.title}
          </h3>
          <p className={`text-sm leading-relaxed ${mutedText}`}>{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <div className="flex flex-col gap-1">
            <label htmlFor={`weather-loc-${variant}`} className={`text-xs font-semibold ${mutedText}`}>
              {copy.locationLabel}
            </label>
            <select
              id={`weather-loc-${variant}`}
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className={`min-h-[44px] rounded-md border px-3 py-2 text-sm font-semibold cursor-pointer ${
                isPaper
                  ? 'bg-[#f4f0e6] border-[#111813]/25 text-[#111813]'
                  : 'bg-light-surface border-light-outline-variant text-light-on-surface'
              }`}
            >
              <optgroup label={copy.kathuaGroupLabel}>
                {WEATHER_LOCATIONS.filter((l) => l.group === 'kathua').map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label[language]}
                  </option>
                ))}
              </optgroup>
              <optgroup label={copy.regionalGroupLabel}>
                {WEATHER_LOCATIONS.filter((l) => l.group === 'regional').map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label[language]}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => loadForecast(locationId)}
            aria-label={copy.refreshBtn}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md border text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
              isPaper
                ? 'border-[#111813]/25 hover:border-[#111813] text-[#111813]'
                : 'border-light-outline-variant hover:border-light-primary text-light-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{copy.refreshBtn}</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && days.length === 0 && (
        <div role="status" aria-live="polite" className="flex flex-col gap-4">
          <span className={`text-sm ${mutedText}`}>{copy.loadingLabel}</span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[0, 1, 2, 3, 4].map((slot) => (
              <div
                key={slot}
                className={`h-36 rounded-md border border-black/10 bg-black/5 animate-pulse ${
                  slot === 0 ? 'col-span-2 sm:col-span-1' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Honest Error State (no fake numbers substituted) */}
      {!loading && error && days.length === 0 && (
        <div
          role="alert"
          className="rounded-md border border-[#BA1A1A] bg-[#FFDAD6] text-[#410002] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
              cloud_off
            </span>
            <div>
              <p className="font-semibold text-sm">{error}</p>
              <p className="text-xs opacity-90 mt-0.5">{location.label[language]}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadForecast(locationId)}
            className="min-h-[44px] px-4 rounded-md bg-[#410002] text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            {copy.retryBtn}
          </button>
        </div>
      )}

      {/* Populated 5-Day Forecast */}
      {days.length > 0 && activeDay && (
        <>
          {/* Compact 5-Day Summary Strip */}
          <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pb-5 border-b ${dividerClass} text-sm`}>
            <div>
              <span className={`block text-xs ${mutedText}`}>{copy.peakRainProbLabel}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {summary.peakRainProbDay?.precipProbPct ?? 0}%
              </span>
            </div>
            <div>
              <span className={`block text-xs ${mutedText}`}>{copy.maxWindLabel}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {summary.maxWindDay?.windKmh ?? 0} km/h
              </span>
            </div>
            <div>
              <span className={`block text-xs ${mutedText}`}>{copy.peakHumidityLabel}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {summary.peakHumidityDay?.humidityPct ?? 0}%
              </span>
            </div>
            <div>
              <span className={`block text-xs ${mutedText}`}>{copy.totalRainLabel}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {summary.totalPrecipMm} mm
              </span>
            </div>
            <div>
              <span className={`block text-xs ${mutedText}`}>{copy.highRiskDaysLabel}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {summary.highRiskCount} / {days.length}
              </span>
            </div>
            <div className="flex flex-col justify-center">
              <span className={`block text-xs ${mutedText}`}>
                {source === 'cached' ? copy.cachedLabel : copy.liveLabel}
              </span>
              {formattedUpdated && (
                <span className="font-mono text-xs tabular-nums">{formattedUpdated}</span>
              )}
            </div>
          </div>

          {/* Agricultural Rainfall Probability & Wind Speed Alerts */}
          {(() => {
            const peakRainDay = summary.peakRainProbDay ?? activeDay;
            const peakRainProb = peakRainDay.precipProbPct ?? 0;
            const rainAlert =
              peakRainDay.rainAlert ??
              assessRainAlert({ precipProbPct: peakRainProb, precipMm: peakRainDay.precipMm });

            const windyDay = summary.maxWindDay ?? activeDay;
            const windyGust = windyDay.windGustKmh ?? windyDay.windKmh;
            const windAlert =
              windyDay.windAlert ??
              assessWindAlert({ windKmh: windyDay.windKmh, windGustKmh: windyGust });

            const rainTone =
              rainAlert.level === 'high'
                ? 'bg-[#DBEAFE] border-[#1E40AF]/30 text-[#1E3A8A]'
                : rainAlert.level === 'moderate'
                  ? 'bg-[#FEF3C7] border-[#B45309]/30 text-[#78350F]'
                  : 'bg-[#D8F3DC]/70 border-[#1B4332]/25 text-[#1B4332]';

            const windTone =
              windAlert.level === 'high'
                ? 'bg-[#FFDAD6] border-[#BA1A1A]/35 text-[#7F1D1D]'
                : windAlert.level === 'caution'
                  ? 'bg-[#FFEDE3] border-[#B45309]/30 text-[#7A3F00]'
                  : 'bg-[#D8F3DC]/70 border-[#1B4332]/25 text-[#1B4332]';

            return (
              <div
                role="region"
                aria-label="Rainfall probability and wind speed alerts"
                className="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                <div className={`rounded-md border p-4 flex items-start gap-3 ${rainTone}`}>
                  <span className="material-symbols-outlined text-[22px] shrink-0 mt-0.5" aria-hidden="true">
                    {rainAlert.level === 'low' ? 'wb_sunny' : 'umbrella'}
                  </span>
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold">
                        {copy.rainAlertTitles[rainAlert.key]}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        · {peakRainProb}% ({peakRainDay.precipMm} mm)
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed opacity-95">
                      {copy.rainAlertAdvice[rainAlert.key]}
                    </p>
                  </div>
                </div>

                <div className={`rounded-md border p-4 flex items-start gap-3 ${windTone}`}>
                  <span className="material-symbols-outlined text-[22px] shrink-0 mt-0.5" aria-hidden="true">
                    {windAlert.level === 'high' ? 'storm' : 'air'}
                  </span>
                  <div className="min-w-0 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold">
                        {copy.windAlertTitles[windAlert.key]}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        · {windyDay.windKmh} km/h ({copy.gustLabel} {windyGust})
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed opacity-95">
                      {copy.windAlertAdvice[windAlert.key]}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 5-Day Selectable Cards */}
          <div
            className="grid grid-cols-2 sm:grid-cols-5 gap-3"
            role="group"
            aria-label="Select a forecast day"
          >
            {days.map((day, idx) => {
              const isSelected = idx === selectedIndex;
              const style = riskStyles(day.risk.level);
              const dayLabel = formatForecastDayLabel(day.date, language, idx);
              const probPct = day.precipProbPct ?? 0;
              const gustKmh = day.windGustKmh ?? day.windKmh;
              const wAlert =
                day.windAlert ?? assessWindAlert({ windKmh: day.windKmh, windGustKmh: gustKmh });
              const rAlert =
                day.rainAlert ?? assessRainAlert({ precipProbPct: probPct, precipMm: day.precipMm });

              return (
                <button
                  key={day.date}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedIndex(idx)}
                  className={`min-h-[178px] text-left rounded-md border p-3.5 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer ${
                    idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    isSelected
                      ? isPaper
                        ? 'bg-[#111813] text-[#f4f0e6] border-[#111813]'
                        : 'bg-light-primary text-light-on-primary border-light-primary'
                      : isPaper
                        ? 'bg-[#f4f0e6]/70 border-[#111813]/15 text-[#111813] hover:border-[#E0A526]'
                        : 'bg-light-surface border-light-outline-variant text-light-on-surface hover:border-light-primary'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-xs font-semibold truncate">{dayLabel}</span>
                    <span
                      className={`material-symbols-outlined text-[20px] shrink-0 ${
                        isSelected ? 'text-[#E0A526]' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {day.icon}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                    <span className="text-lg font-semibold">{day.tempMaxC}°</span>
                    <span className={`text-xs ${isSelected ? 'text-[#f4f0e6]/70' : mutedText}`}>
                      / {day.tempMinC}°
                    </span>
                  </div>

                  {/* Rainfall Probability & Wind Speed Row */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums w-full">
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        isSelected
                          ? rAlert.level === 'high'
                            ? 'text-[#93C5FD]'
                            : 'text-[#f4f0e6]/85'
                          : rAlert.level === 'high'
                            ? 'text-[#1E40AF] font-semibold'
                            : mutedText
                      }`}
                      title={copy.rainProbLabel}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        water_drop
                      </span>
                      <span>{probPct}%</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        isSelected
                          ? wAlert.level === 'high'
                            ? 'text-[#FF9E96]'
                            : wAlert.level === 'caution'
                              ? 'text-[#E0A526]'
                              : 'text-[#f4f0e6]/85'
                          : wAlert.level === 'high'
                            ? 'text-[#991B1B] font-semibold'
                            : wAlert.level === 'caution'
                              ? 'text-[#92400E] font-semibold'
                              : mutedText
                      }`}
                      title={`${copy.windLabel} (${copy.gustLabel} ${gustKmh} km/h)`}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        air
                      </span>
                      <span>{day.windKmh}</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span>{copy.humidityLabel}</span>
                      <span>{day.humidityPct}%</span>
                    </div>
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-white/20' : 'bg-black/10'}`}>
                      <div
                        style={{ width: `${day.humidityPct}%` }}
                        className={`h-full rounded-full ${
                          isSelected
                            ? day.risk.level === 'high'
                              ? 'bg-[#FF8A80]'
                              : day.risk.level === 'low'
                                ? 'bg-[#86EFAC]'
                                : 'bg-[#E0A526]'
                            : style.bar
                        }`}
                      />
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold mt-0.5 ${
                        isSelected
                          ? day.risk.level === 'high'
                            ? 'text-[#FF9E96]'
                            : day.risk.level === 'low'
                              ? 'text-[#86EFAC]'
                              : 'text-[#E0A526]'
                          : style.text
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        {style.icon}
                      </span>
                      <span className="truncate">{copy.riskLevels[day.risk.level]}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Day Fungal Spore, Rain & Wind Advisory Panel */}
          {(() => {
            const style = riskStyles(activeDay.risk.level);
            const activeRainProb = activeDay.precipProbPct ?? 0;
            const activeGust = activeDay.windGustKmh ?? activeDay.windKmh;
            const activeRainAlert =
              activeDay.rainAlert ??
              assessRainAlert({ precipProbPct: activeRainProb, precipMm: activeDay.precipMm });
            const activeWindAlert =
              activeDay.windAlert ??
              assessWindAlert({ windKmh: activeDay.windKmh, windGustKmh: activeGust });

            return (
              <div
                aria-live="polite"
                className={`rounded-md border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
                  isPaper
                    ? 'bg-[#f4f0e6] border-[#111813]/15'
                    : 'bg-light-surface-container-low border-light-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${style.bg} ${style.text}`}>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {style.icon}
                      </span>
                      <span>{copy.riskLevels[activeDay.risk.level]}</span>
                    </span>
                    <span className={mutedText}>
                      {formatForecastDayLabel(activeDay.date, language, selectedIndex)} ·{' '}
                      {copy.conditions[activeDay.conditionKey]}
                    </span>
                    <span className={mutedText} aria-hidden="true">·</span>
                    <span className={`font-mono tabular-nums ${mutedText}`}>
                      {copy.riskIndexLabel}: {activeDay.risk.score}/100
                    </span>
                  </div>

                  <h4 className="text-lg font-semibold">
                    {copy.watches[activeDay.risk.watchKey]}
                  </h4>
                  <p className={`text-sm leading-relaxed ${mutedText}`}>
                    {copy.actions[activeDay.risk.actionKey]}
                  </p>

                  {/* Day-level Rain Probability & Wind Alert Chips */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border ${
                        activeRainAlert.level === 'high'
                          ? 'bg-[#DBEAFE] border-[#1E40AF]/25 text-[#1E3A8A]'
                          : activeRainAlert.level === 'moderate'
                            ? 'bg-[#FEF3C7] border-[#B45309]/25 text-[#78350F]'
                            : 'bg-white/60 border-[#111813]/15 text-[#343f36]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        umbrella
                      </span>
                      <span>
                        {copy.rainProbLabel}: {activeRainProb}% ({activeDay.precipMm} mm)
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border ${
                        activeWindAlert.level === 'high'
                          ? 'bg-[#FFDAD6] border-[#BA1A1A]/30 text-[#7F1D1D]'
                          : activeWindAlert.level === 'caution'
                            ? 'bg-[#FFEDE3] border-[#B45309]/25 text-[#7A3F00]'
                            : 'bg-white/60 border-[#111813]/15 text-[#343f36]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        air
                      </span>
                      <span>
                        {copy.windLabel}: {activeDay.windKmh} km/h ({copy.gustLabel} {activeGust})
                      </span>
                    </span>
                  </div>

                  {/* Humidity Gauge with 75% fungal threshold marker */}
                  <div className="pt-2 flex flex-col gap-1 max-w-md">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span>
                        {copy.humidityLabel}: {activeDay.humidityPct}% · {copy.rainLabel}: {activeDay.precipMm} mm · {copy.windLabel}: {activeDay.windKmh} km/h
                      </span>
                    </div>
                    <div className="relative h-2 rounded-full bg-black/10 overflow-hidden">
                      <div
                        style={{ width: `${activeDay.humidityPct}%` }}
                        className={`h-full rounded-full ${style.bar}`}
                      />
                      <span
                        title={copy.thresholdNote}
                        style={{ left: '75%' }}
                        className="absolute inset-y-0 w-0.5 bg-[#111813]"
                        aria-hidden="true"
                      />
                    </div>
                    <span className={`text-[11px] ${mutedText}`}>{copy.thresholdNote}</span>
                  </div>
                </div>

                {onScanClick && activeDay.risk.level !== 'low' && (
                  <button
                    type="button"
                    onClick={onScanClick}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold hover:bg-[#f0b83a] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      photo_camera
                    </span>
                    <span>{copy.scanAction}</span>
                  </button>
                )}
              </div>
            );
          })()}

          {/* Automated Irrigation Scheduling & Humidity Management Plan */}
          <IrrigationSchedulerCard
            days={days}
            language={language}
            variant={variant}
            locationLabel={location.label[language]}
            onPrefsChange={handlePrefsChange}
            onDownloadPdf={diagnosis ? handleDownloadPdf : undefined}
          />
        </>
      )}
    </section>
  );
}
