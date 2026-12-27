import { useEffect, useMemo, useState } from 'react';
import type { Language } from '../data/cropData';
import { ForecastDay, formatForecastDayLabel } from '../utils/fungalRisk';
import {
  buildIrrigationSchedule,
  CropType,
  formatLitersShort,
  HumidityAdviceKey,
  IrrigationAction,
  IrrigationDayPlan,
  IrrigationScheduleSummary,
  SoilType,
} from '../utils/irrigationPlan';

const DEFAULT_PREFS: IrrigationPrefs = {
  crop: 'wheat',
  soil: 'loam',
  autoAdjust: true,
  reminderSaved: false,
};

interface IrrigationPrefs {
  crop: CropType;
  soil: SoilType;
  autoAdjust: boolean;
  reminderSaved: boolean;
}

interface IrrigationCopy {
  kicker: string;
  title: string;
  subtitle: string;
  cropLabel: string;
  soilLabel: string;
  autoAdjustLabel: string;
  autoAdjustOn: string;
  autoAdjustOff: string;
  crops: Record<CropType, string>;
  soils: Record<SoilType, string>;
  nextIrrigateLabel: string;
  rainSkipsLabel: string;
  humidityHoldsLabel: string;
  waterSavedLabel: string;
  noIrrigationNeeded: string;
  perAcre: string;
  savedSuffix: string;
  noPumpRun: string;
  actions: Record<IrrigationAction, string>;
  windows: Record<IrrigationDayPlan['windowLabel'], string>;
  reasons: Record<IrrigationDayPlan['reasonKey'], string>;
  humidityHeading: string;
  humiditySummaries: Record<HumidityAdviceKey, string>;
  humidityTips: Record<'no_overhead' | 'drain_furrows' | 'morning_only' | 'space_canopy', string>;
  reminderBtn: string;
  reminderSavedText: string;
  downloadPdfBtn: string;
  downloadPdfDone: string;
  rainTag: string;
  humidityTag: string;
  daysUnit: string;
}

const COPY: Record<Language, IrrigationCopy> = {
  en: {
    kicker: 'Automated Irrigation & Humidity Plan',
    title: 'Smart watering schedule for upcoming rain',
    subtitle:
      'Automatically skips or holds pump runs based on 48-hour rainfall predictions, crop demand, soil retention, and fungal humidity risk.',
    cropLabel: 'Crop',
    soilLabel: 'Soil type',
    autoAdjustLabel: 'Auto-adjust for rain & humidity',
    autoAdjustOn: 'Auto ON',
    autoAdjustOff: 'Baseline',
    crops: {
      wheat: 'Wheat',
      paddy: 'Paddy / Rice',
      maize: 'Maize',
      vegetables: 'Vegetables',
    },
    soils: {
      loam: 'Loam (balanced)',
      sandy: 'Sandy (fast-draining)',
      clay: 'Clay (holds moisture)',
    },
    nextIrrigateLabel: 'Next irrigation',
    rainSkipsLabel: 'Rain skips',
    humidityHoldsLabel: 'Humidity holds',
    waterSavedLabel: 'Water saved / acre',
    noIrrigationNeeded: 'None in 5 days',
    perAcre: '/ acre',
    savedSuffix: 'saved',
    noPumpRun: 'No pump run',
    actions: {
      skip_rain: 'Skip · Rain',
      hold_humidity: 'Hold · Moisture',
      light_drip: 'Light drip',
      irrigate: 'Irrigate',
    },
    windows: {
      morning_early: '05:30–07:30 AM',
      morning_cool: '06:00–08:30 AM',
      none: 'Pump OFF',
    },
    reasons: {
      rain_expected_today: 'Rainfall expected today — natural soil recharge.',
      rain_expected_tomorrow: 'Upcoming rain within 48h — pausing pump prevents runoff.',
      high_humidity_hold: 'Air humidity is high — holding water limits fungal leaf wetness.',
      soil_moist_hold: 'Soil moisture remains adequate from recent cool conditions.',
      dry_warm_full: 'Low humidity and dry forecast — run full morning root-zone cycle.',
      moderate_light_drip: 'Moderate need with elevated humidity — use light drip only.',
      baseline_schedule: 'Fixed interval schedule (weather automation turned off).',
    },
    humidityHeading: 'Humidity & airflow management',
    humiditySummaries: {
      drain_before_rain:
        'Incoming rain plus high humidity can trap stagnant water in furrows and trigger blight or root rot.',
      avoid_overhead_wet:
        'Elevated humidity slows evaporation. Keep crop leaves dry to block fungal spore germination.',
      morning_root_zone:
        'Water strictly at the root zone in early morning so surface moisture dries before evening dew.',
      normal_airflow:
        'Humidity stays balanced across the 5-day window. Maintain normal furrow airflow and morning cycles.',
    },
    humidityTips: {
      drain_furrows: 'Clear field outlet drains before predicted rain arrives.',
      no_overhead: 'Pause overhead sprinklers — switch to furrow or drip lines only.',
      morning_only: 'Finish watering before 8:30 AM so leaves dry in sunlight.',
      space_canopy: 'Thin dense shaded edges or prune lower yellowing leaves for airflow.',
    },
    reminderBtn: 'Save 6:00 AM pump plan',
    reminderSavedText: 'Plan saved on this device',
    downloadPdfBtn: 'Download PDF Report',
    downloadPdfDone: 'PDF downloaded',
    rainTag: 'Rain',
    humidityTag: 'RH',
    daysUnit: 'days',
  },
  hi: {
    kicker: 'स्वचालित सिंचाई एवं नमी प्रबंधन',
    title: 'आगामी बारिश के अनुसार स्मार्ट सिंचाई योजना',
    subtitle:
      '48 घंटे की बारिश की संभावना, फसल की मांग, मिट्टी की नमी और फफूंद के खतरे के आधार पर मोटर चलाने या रोकने की सलाह।',
    cropLabel: 'फसल',
    soilLabel: 'मिट्टी का प्रकार',
    autoAdjustLabel: 'बारिश व नमी से स्वतः समायोजन',
    autoAdjustOn: 'ऑटो चालू',
    autoAdjustOff: 'सामान्य तय समय',
    crops: {
      wheat: 'गेहूँ',
      paddy: 'धान',
      maize: 'मक्का',
      vegetables: 'सब्जियाँ',
    },
    soils: {
      loam: 'दोमट (संतुलित)',
      sandy: 'बलुई (तेज़ निकास)',
      clay: 'चिकनी (अधिक नमी)',
    },
    nextIrrigateLabel: 'अगली सिंचाई',
    rainSkipsLabel: 'बारिश से रोक',
    humidityHoldsLabel: 'नमी से रोक',
    waterSavedLabel: 'पानी बचत / एकड़',
    noIrrigationNeeded: '5 दिन ज़रूरत नहीं',
    perAcre: '/ एकड़',
    savedSuffix: 'बचत',
    noPumpRun: 'मोटर बंद',
    actions: {
      skip_rain: 'रोकें · बारिश',
      hold_humidity: 'रोकें · नमी',
      light_drip: 'हल्की ड्रिप',
      irrigate: 'सिंचाई करें',
    },
    windows: {
      morning_early: 'सुबह 05:30–07:30',
      morning_cool: 'सुबह 06:00–08:30',
      none: 'पंप बंद',
    },
    reasons: {
      rain_expected_today: 'आज बारिश की संभावना है — मिट्टी प्राकृतिक रूप से नम होगी।',
      rain_expected_tomorrow: 'अगले 48 घंटों में बारिश संभावित — सिंचाई रोकने से पानी बचेगा।',
      high_humidity_hold: 'हवा में अधिक नमी — सिंचाई रोकने से पत्तियों पर फफूंद नहीं बढ़ेगी।',
      soil_moist_hold: 'ठंडे मौसम के कारण मिट्टी में पर्याप्त नमी मौजूद है।',
      dry_warm_full: 'कम नमी और सूखे दिन — सुबह जड़ों में पूरी सिंचाई करें।',
      moderate_light_drip: 'हल्की ज़रूरत और ऊँची नमी — केवल हल्की ड्रिप दें।',
      baseline_schedule: 'पुराना तय अंतराल (मौसम ऑटोमेशन बंद है)।',
    },
    humidityHeading: 'नमी व हवा प्रबंधन सलाह',
    humiditySummaries: {
      drain_before_rain:
        'बारिश और अधिक नमी से खेत में पानी भर सकता है, जिससे झुलसा और जड़ गलन बढ़ सकती है।',
      avoid_overhead_wet:
        'ऊँची नमी में पत्तियां देर से सूखती हैं। फफूंद रोकने के लिए पत्तियों को सूखा रखें।',
      morning_root_zone:
        'सुबह जल्दी केवल जड़ क्षेत्र में पानी दें ताकि शाम की ओस से पहले नमी सूख जाए।',
      normal_airflow:
        '5 दिन नमी संतुलित है। सामान्य सुबह की सिंचाई और खेत में हवा का बहाव बनाए रखें।',
    },
    humidityTips: {
      drain_furrows: 'बारिश से पहले खेत की नालियाँ साफ़ करें।',
      no_overhead: 'ऊपरी स्प्रिंकलर बंद रखें — केवल ड्रिप या नाली सिंचाई करें।',
      morning_only: 'सुबह 8:30 बजे से पहले सिंचाई पूरी कर लें।',
      space_canopy: 'छायादार किनारों से पीली पत्तियाँ हटाकर हवा का बहाव बढ़ाएँ।',
    },
    reminderBtn: 'सुबह 6:00 बजे की योजना सहेजें',
    reminderSavedText: 'योजना इस डिवाइस में सहेजी गई',
    downloadPdfBtn: 'PDF रिपोर्ट डाउनलोड करें',
    downloadPdfDone: 'PDF डाउनलोड हुई',
    rainTag: 'बारिश',
    humidityTag: 'नमी',
    daysUnit: 'दिन',
  },
  pa: {
    kicker: 'ਆਟੋਮੈਟਿਕ ਸਿੰਚਾਈ ਤੇ ਨਮੀ ਪ੍ਰਬੰਧਨ',
    title: 'ਆਉਣ ਵਾਲੇ ਮੀਂਹ ਅਨੁਸਾਰ ਸਮਾਰਟ ਸਿੰਚਾਈ',
    subtitle:
      '48 ਘੰਟਿਆਂ ਦੇ ਮੀਂਹ, ਫ਼ਸਲ ਦੀ ਲੋੜ, ਮਿੱਟੀ ਦੀ ਨਮੀ ਅਤੇ ਉੱਲੀ ਦੇ ਖ਼ਤਰੇ ਮੁਤਾਬਕ ਮੋਟਰ ਚਲਾਉਣ ਜਾਂ ਰੋਕਣ ਦਾ ਸਹੀ ਸਮਾਂ।',
    cropLabel: 'ਫ਼ਸਲ',
    soilLabel: 'ਮਿੱਟੀ ਦੀ ਕਿਸਮ',
    autoAdjustLabel: 'ਮੀਂਹ ਤੇ ਨਮੀ ਮੁਤਾਬਕ ਆਟੋ ਬਦਲਾਅ',
    autoAdjustOn: 'ਆਟੋ ਚਾਲੂ',
    autoAdjustOff: 'ਤੈਅ ਸਮਾਂ',
    crops: {
      wheat: 'ਕਣਕ',
      paddy: 'ਝੋਨਾ',
      maize: 'ਮੱਕੀ',
      vegetables: 'ਸਬਜ਼ੀਆਂ',
    },
    soils: {
      loam: 'ਦੋਮਟ (ਸੰਤੁਲਿਤ)',
      sandy: 'ਰੇਤਲੀ (ਜਲਦੀ ਨਿਕਾਸ)',
      clay: 'ਚੀਕਣੀ (ਵੱਧ ਨਮੀ)',
    },
    nextIrrigateLabel: 'ਅਗਲੀ ਸਿੰਚਾਈ',
    rainSkipsLabel: 'ਮੀਂਹ ਕਾਰਨ ਰੋਕ',
    humidityHoldsLabel: 'ਨਮੀ ਕਾਰਨ ਰੋਕ',
    waterSavedLabel: 'ਪਾਣੀ ਬਚਤ / ਏਕੜ',
    noIrrigationNeeded: '5 ਦਿਨ ਲੋੜ ਨਹੀਂ',
    perAcre: '/ ਏਕੜ',
    savedSuffix: 'ਬਚਤ',
    noPumpRun: 'ਮੋਟਰ ਬੰਦ',
    actions: {
      skip_rain: 'ਰੋਕੋ · ਮੀਂਹ',
      hold_humidity: 'ਰੋਕੋ · ਨਮੀ',
      light_drip: 'ਹਲਕੀ ਡ੍ਰਿਪ',
      irrigate: 'ਸਿੰਚਾਈ ਕਰੋ',
    },
    windows: {
      morning_early: 'ਸਵੇਰੇ 05:30–07:30',
      morning_cool: 'ਸਵੇਰੇ 06:00–08:30',
      none: 'ਪੰਪ ਬੰਦ',
    },
    reasons: {
      rain_expected_today: 'ਅੱਜ ਮੀਂਹ ਦੀ ਸੰਭਾਵਨਾ — ਕੁਦਰਤੀ ਨਮੀ ਮਿਲੇਗੀ।',
      rain_expected_tomorrow: '48 ਘੰਟਿਆਂ ਵਿੱਚ ਮੀਂਹ ਆ ਸਕਦਾ ਹੈ — ਮੋਟਰ ਰੋਕ ਕੇ ਪਾਣੀ ਬਚਾਓ।',
      high_humidity_hold: 'ਹਵਾ ਵਿੱਚ ਵੱਧ ਨਮੀ — ਪਾਣੀ ਰੋਕਣ ਨਾਲ ਉੱਲੀ ਘਟੇਗੀ।',
      soil_moist_hold: 'ਠੰਢੇ ਮੌਸਮ ਕਰਕੇ ਮਿੱਟੀ ਵਿੱਚ ਕਾਫ਼ੀ ਨਮੀ ਹੈ।',
      dry_warm_full: 'ਘੱਟ ਨਮੀ ਤੇ ਸੁੱਕੇ ਦਿਨ — ਸਵੇਰੇ ਜੜ੍ਹਾਂ ਵਿੱਚ ਪੂਰਾ ਪਾਣੀ ਦਿਓ।',
      moderate_light_drip: 'ਹਲਕੀ ਲੋੜ ਤੇ ਵੱਧ ਨਮੀ — ਸਿਰਫ਼ ਹਲਕੀ ਡ੍ਰਿਪ ਚਲਾਓ।',
      baseline_schedule: 'ਪੁਰਾਣਾ ਤੈਅ ਸਮਾਂ (ਮੌਸਮ ਆਟੋਮੇਸ਼ਨ ਬੰਦ)।',
    },
    humidityHeading: 'ਨਮੀ ਤੇ ਹਵਾ ਪ੍ਰਬੰਧਨ ਸਲਾਹ',
    humiditySummaries: {
      drain_before_rain:
        'ਮੀਂਹ ਤੇ ਵੱਧ ਨਮੀ ਨਾਲ ਖੇਤ ਵਿੱਚ ਪਾਣੀ ਖੜ੍ਹ ਸਕਦਾ ਹੈ, ਜਿਸ ਨਾਲ ਝੁਲਸ ਰੋਗ ਵਧਦਾ ਹੈ।',
      avoid_overhead_wet:
        'ਵੱਧ ਨਮੀ ਵਿੱਚ ਪੱਤੇ ਦੇਰ ਨਾਲ ਸੁੱਕਦੇ ਹਨ। ਉੱਲੀ ਰੋਕਣ ਲਈ ਪੱਤੇ ਸੁੱਕੇ ਰੱਖੋ।',
      morning_root_zone:
        'ਸਵੇਰੇ ਸਿਰਫ਼ ਜੜ੍ਹਾਂ ਕੋਲ ਪਾਣੀ ਦਿਓ ਤਾਂ ਜੋ ਸ਼ਾਮ ਦੀ ਤ੍ਰੇਲ ਤੋਂ ਪਹਿਲਾਂ ਨਮੀ ਸੁੱਕ ਜਾਵੇ।',
      normal_airflow:
        '5 ਦਿਨ ਨਮੀ ਸੰਤੁਲਿਤ ਹੈ। ਸਵੇਰ ਦੀ ਆਮ ਸਿੰਚਾਈ ਤੇ ਹਵਾ ਦੀ ਆਵਾਜਾਈ ਬਣਾਈ ਰੱਖੋ।',
    },
    humidityTips: {
      drain_furrows: 'ਮੀਂਹ ਤੋਂ ਪਹਿਲਾਂ ਨਿਕਾਸ ਵਾਲੀਆਂ ਖਾਲਾਂ ਸਾਫ਼ ਕਰੋ।',
      no_overhead: 'ਉੱਪਰੋਂ ਫੁਹਾਰਾ ਬੰਦ ਰੱਖੋ — ਸਿਰਫ਼ ਡ੍ਰਿਪ ਜਾਂ ਖਾਲ ਨਾਲ ਪਾਣੀ ਦਿਓ।',
      morning_only: 'ਸਵੇਰੇ 8:30 ਵਜੇ ਤੋਂ ਪਹਿਲਾਂ ਪਾਣੀ ਦੇਣਾ ਮੁਕਾਓ।',
      space_canopy: 'ਛਾਂ ਵਾਲੇ ਪਾਸਿਆਂ ਤੋਂ ਪੀਲੇ ਪੱਤੇ ਹਟਾ ਕੇ ਹਵਾ ਲੰਘਣ ਦਿਓ।',
    },
    reminderBtn: 'ਸਵੇਰੇ 6:00 ਦੀ ਯੋਜਨਾ ਸੰਭਾਲੋ',
    reminderSavedText: 'ਯੋਜਨਾ ਇਸ ਫ਼ੋਨ ਵਿੱਚ ਸੰਭਾਲੀ ਗਈ',
    downloadPdfBtn: 'PDF ਰਿਪੋਰਟ ਡਾਊਨਲੋਡ ਕਰੋ',
    downloadPdfDone: 'PDF ਡਾਊਨਲੋਡ ਹੋਈ',
    rainTag: 'ਮੀਂਹ',
    humidityTag: 'ਨਮੀ',
    daysUnit: 'ਦਿਨ',
  },
  doi: {
    kicker: 'अपने आप सिंचाई ते नमी दा हिसाब',
    title: 'औणे आह्ली बरखा मताबक स्मार्ट सिंचाई',
    subtitle:
      '48 घैंटे दी बरखा, फसल दी लोढ़, मट्टी दी नमी ते फफूंद दे खतरे मताबक मोटर चलाने जां रोकने दी सलाह।',
    cropLabel: 'फसल',
    soilLabel: 'मट्टी दी किस्म',
    autoAdjustLabel: 'बरखा ते नमी कन्ने ऑटो बदलाव',
    autoAdjustOn: 'ऑटो चालू',
    autoAdjustOff: 'तै टैम',
    crops: {
      wheat: 'कणक',
      paddy: 'धान',
      maize: 'मक्की',
      vegetables: 'सब्ज़ियाँ',
    },
    soils: {
      loam: 'दोमट (बराबर)',
      sandy: 'रेतली (तेज़ निकास)',
      clay: 'चिकनी (जादा नमी)',
    },
    nextIrrigateLabel: 'अगली सिंचाई',
    rainSkipsLabel: 'बरखा कन्ने रोक',
    humidityHoldsLabel: 'नमी कन्ने रोक',
    waterSavedLabel: 'पाणी बचत / एकड़',
    noIrrigationNeeded: '5 दिन लोढ़ नेईं',
    perAcre: '/ एकड़',
    savedSuffix: 'बचत',
    noPumpRun: 'मोटर बंद',
    actions: {
      skip_rain: 'रोको · बरखा',
      hold_humidity: 'रोको · नमी',
      light_drip: 'हलकी ड्रिप',
      irrigate: 'सिंचाई करो',
    },
    windows: {
      morning_early: 'सवेरे 05:30–07:30',
      morning_cool: 'सवेरे 06:00–08:30',
      none: 'पंप बंद',
    },
    reasons: {
      rain_expected_today: 'अज्ज बरखा होई सकदी ऐ — कुदरती नमी मिलग।',
      rain_expected_tomorrow: '48 घैंटे च बरखा औणी ऐ — मोटर रोकी ने पाणी बचाओ।',
      high_humidity_hold: 'ब्यार च जादा नमी ऐ — पाणी रोकने कन्ने फफूंद घट्ट रौह्ग।',
      soil_moist_hold: 'ठंडे मौसम कन्ने मट्टी च काफी नमी ऐ।',
      dry_warm_full: 'घट्ट नमी ते सुक्के दिन — सवेरे जड़ां च पूरा पाणी देओ।',
      moderate_light_drip: 'हलकी लोढ़ ते जादा नमी — बस हलकी ड्रिप चलाओ।',
      baseline_schedule: 'पुराणा तै टैम (मौसम ऑटो बंद)।',
    },
    humidityHeading: 'नमी ते ब्यार सलाह',
    humiditySummaries: {
      drain_before_rain:
        'बरखा ते जादा नमी कन्ने खेत च पाणी खड़ी सकदा ऐ ते झुलसा रोग बद्धी सकदा ऐ।',
      avoid_overhead_wet:
        'जादा नमी च पत्ते देर कन्ने सुक्कदे न। फफूंद रोकने आस्तै पत्ते सुक्के रक्खो।',
      morning_root_zone:
        'सवेरे बस जड़ां कोले पाणी देओ तां जो शाम तक्क नमी सुक्की जा।',
      normal_airflow:
        '5 दिन नमी ठीक ऐ। आम सवेरे दी सिंचाई ते ब्यार दा रास्त ठीक रक्खो।',
    },
    humidityTips: {
      drain_furrows: 'बरखा शा पैह्ले पाणी निकलने आह्ली नालियाँ साफ करो।',
      no_overhead: 'उप्परों फव्वारा बंद रक्खो — ड्रिप जां नाली कन्ने पाणी देओ।',
      morning_only: 'सवेरे 8:30 बजे शा पैह्ले सिंचाई मुकाओ।',
      space_canopy: 'छां आह्ले पत्तें गी हटाई ने हवा लंघणे देओ।',
    },
    reminderBtn: 'सवेरे 6:00 दी योजना सहेजो',
    reminderSavedText: 'योजना इस फोन च सहेजी गेई',
    downloadPdfBtn: 'PDF रिपोर्ट डाउनलोड करो',
    downloadPdfDone: 'PDF डाउनलोड होई',
    rainTag: 'बरखा',
    humidityTag: 'नमी',
    daysUnit: 'दिन',
  },
};

function readPrefs(): IrrigationPrefs {
  return { ...DEFAULT_PREFS };
}

interface IrrigationSchedulerCardProps {
  days: ForecastDay[];
  language: Language;
  variant: 'paper' | 'light';
  locationLabel: string;
  onDownloadPdf?: (ctx: {
    crop: CropType;
    soil: SoilType;
    autoAdjust: boolean;
    schedule: IrrigationScheduleSummary;
  }) => void;
  onPrefsChange?: (prefs: { crop: CropType; soil: SoilType; autoAdjust: boolean }) => void;
}

export function IrrigationSchedulerCard({
  days,
  language,
  variant,
  locationLabel,
  onDownloadPdf,
  onPrefsChange,
}: IrrigationSchedulerCardProps) {
  const copy = COPY[language];
  const [prefs, setPrefs] = useState<IrrigationPrefs>(() => readPrefs());
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  useEffect(() => {
    onPrefsChange?.({
      crop: prefs.crop,
      soil: prefs.soil,
      autoAdjust: prefs.autoAdjust,
    });
  }, [prefs, onPrefsChange]);

  const schedule = useMemo(
    () => buildIrrigationSchedule(days, prefs.crop, prefs.soil, prefs.autoAdjust),
    [days, prefs.crop, prefs.soil, prefs.autoAdjust],
  );

  const handleDownloadClick = () => {
    if (!onDownloadPdf) return;
    onDownloadPdf({
      crop: prefs.crop,
      soil: prefs.soil,
      autoAdjust: prefs.autoAdjust,
      schedule,
    });
    setPdfDownloaded(true);
    window.setTimeout(() => setPdfDownloaded(false), 3000);
  };

  const isPaper = variant === 'paper';
  const mutedText = isPaper ? 'text-[#475249]' : 'text-light-on-surface-variant';
  const dividerClass = isPaper ? 'border-[#111813]/12' : 'border-light-surface-container';
  const surfaceBg = isPaper
    ? 'bg-[#f4f0e6] border-[#111813]/15'
    : 'bg-light-surface-container-low border-light-outline-variant';

  const actionStyle = (action: IrrigationAction) => {
    switch (action) {
      case 'skip_rain':
        return {
          icon: 'umbrella',
          badge: 'bg-[#DBEAFE] text-[#1E3A8A]',
        };
      case 'hold_humidity':
        return {
          icon: 'humidity_high',
          badge: 'bg-[#FFEDE3] text-[#7A3F00]',
        };
      case 'light_drip':
        return {
          icon: 'water_drop',
          badge: 'bg-[#D8F3DC] text-[#1B4332]',
        };
      case 'irrigate':
      default:
        return {
          icon: 'sprinkler',
          badge: 'bg-[#111813] text-[#E0A526]',
        };
    }
  };

  const tipIcon = (key: 'no_overhead' | 'drain_furrows' | 'morning_only' | 'space_canopy') => {
    switch (key) {
      case 'drain_furrows':
        return 'waves';
      case 'no_overhead':
        return 'do_not_disturb_on';
      case 'space_canopy':
        return 'air';
      case 'morning_only':
      default:
        return 'wb_twilight';
    }
  };

  const nextDayText = schedule.nextIrrigateDay
    ? `${formatForecastDayLabel(schedule.nextIrrigateDay.date, language, schedule.nextIrrigateDay.dayIndex)} · ${copy.windows[schedule.nextIrrigateDay.windowLabel]}`
    : copy.noIrrigationNeeded;

  return (
    <div
      aria-label="Automated irrigation scheduling and humidity management"
      className={`pt-6 border-t ${dividerClass} flex flex-col gap-5`}
    >
      {/* Header + Crop / Soil / Auto Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="max-w-2xl flex flex-col gap-1.5">
          <div className={`flex items-center gap-2 text-xs font-semibold ${mutedText}`}>
            <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h4
            style={{
              fontFamily: isPaper ? 'var(--font-editorial-serif)' : undefined,
            }}
            className="text-xl sm:text-2xl font-semibold leading-tight"
          >
            {copy.title}
          </h4>
          <p className={`text-sm leading-relaxed ${mutedText}`}>{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3 shrink-0">
          <div className="flex flex-col gap-1">
            <label htmlFor={`irr-crop-${variant}`} className={`text-xs font-semibold ${mutedText}`}>
              {copy.cropLabel}
            </label>
            <select
              id={`irr-crop-${variant}`}
              value={prefs.crop}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  crop: e.target.value as CropType,
                  reminderSaved: false,
                }))
              }
              className="min-h-[44px] rounded-md border border-[#111813]/25 bg-[#f4f0e6] text-[#111813] px-3 py-2 text-sm font-semibold cursor-pointer"
            >
              {(['wheat', 'paddy', 'maize', 'vegetables'] as CropType[]).map((c) => (
                <option key={c} value={c}>
                  {copy.crops[c]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={`irr-soil-${variant}`} className={`text-xs font-semibold ${mutedText}`}>
              {copy.soilLabel}
            </label>
            <select
              id={`irr-soil-${variant}`}
              value={prefs.soil}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  soil: e.target.value as SoilType,
                  reminderSaved: false,
                }))
              }
              className="min-h-[44px] rounded-md border border-[#111813]/25 bg-[#f4f0e6] text-[#111813] px-3 py-2 text-sm font-semibold cursor-pointer"
            >
              {(['loam', 'sandy', 'clay'] as SoilType[]).map((s) => (
                <option key={s} value={s}>
                  {copy.soils[s]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={prefs.autoAdjust}
            aria-label={copy.autoAdjustLabel}
            onClick={() =>
              setPrefs((p) => ({ ...p, autoAdjust: !p.autoAdjust, reminderSaved: false }))
            }
            className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              prefs.autoAdjust
                ? 'bg-[#111813] text-[#f4f0e6] border-[#111813]'
                : 'bg-[#f4f0e6] text-[#111813] border-[#111813]/25 hover:border-[#E0A526]'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                prefs.autoAdjust ? 'text-[#E0A526]' : ''
              }`}
              aria-hidden="true"
            >
              {prefs.autoAdjust ? 'auto_mode' : 'schedule'}
            </span>
            <span>{prefs.autoAdjust ? copy.autoAdjustOn : copy.autoAdjustOff}</span>
          </button>
        </div>
      </div>

      {/* Compact 4-Metric Plan Summary */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-y ${dividerClass}`}>
        <div>
          <span className={`block text-xs ${mutedText}`}>{copy.nextIrrigateLabel}</span>
          <span className="font-mono text-sm sm:text-base font-semibold tabular-nums block mt-0.5">
            {nextDayText}
          </span>
        </div>
        <div>
          <span className={`block text-xs ${mutedText}`}>{copy.rainSkipsLabel}</span>
          <span className="font-mono text-base font-semibold tabular-nums block mt-0.5">
            {schedule.rainSkipDays} {copy.daysUnit}
          </span>
        </div>
        <div>
          <span className={`block text-xs ${mutedText}`}>{copy.humidityHoldsLabel}</span>
          <span className="font-mono text-base font-semibold tabular-nums block mt-0.5">
            {schedule.humidityHoldDays} {copy.daysUnit}
          </span>
        </div>
        <div>
          <span className={`block text-xs ${mutedText}`}>{copy.waterSavedLabel}</span>
          <span className="font-mono text-base font-semibold text-[#1B4332] tabular-nums block mt-0.5">
            {formatLitersShort(schedule.totalSavedLiters)} {copy.perAcre}
          </span>
        </div>
      </div>

      {/* 5-Day Automated Irrigation Timeline */}
      <ul
        aria-label="5-day irrigation schedule"
        className="divide-y divide-[#111813]/12 rounded-md border border-[#111813]/15 overflow-hidden bg-[#faf7f0]"
      >
        {schedule.plans.map((plan) => {
          const style = actionStyle(plan.action);
          const forecastDay = days[plan.dayIndex];
          const dayLabel = formatForecastDayLabel(plan.date, language, plan.dayIndex);
          return (
            <li
              key={plan.date}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0">
                <div className="sm:w-40 shrink-0">
                  <span className="block text-sm font-semibold text-[#111813]">{dayLabel}</span>
                  <span className={`block font-mono text-[11px] tabular-nums whitespace-nowrap ${mutedText}`}>
                    {copy.rainTag} {forecastDay?.precipMm ?? 0} mm · {copy.humidityTag}{' '}
                    {plan.humidityPct}%
                  </span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold w-fit shrink-0 ${style.badge}`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {style.icon}
                  </span>
                  <span>{copy.actions[plan.action]}</span>
                </span>

                <p className={`text-xs sm:text-sm leading-snug ${mutedText}`}>
                  {copy.reasons[plan.reasonKey]}
                </p>
              </div>

              <div className="flex md:flex-col items-center md:items-end justify-between gap-1 shrink-0 md:text-right font-mono tabular-nums">
                <span className="text-xs font-semibold text-[#111813]">
                  {plan.recommendedMm > 0
                    ? `${plan.recommendedMm} mm · ${formatLitersShort(plan.litersPerAcre)}`
                    : plan.savedLitersPerAcre > 0
                      ? `0 L · ${formatLitersShort(plan.savedLitersPerAcre)} ${copy.savedSuffix}`
                      : '0 L'}
                </span>
                <span className={`text-[11px] ${mutedText}`}>
                  {plan.recommendedMm > 0 ? copy.windows[plan.windowLabel] : copy.noPumpRun}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Humidity & Airflow Management Advice Panel */}
      <div className={`rounded-md border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${surfaceBg}`}>
        <div className="flex flex-col gap-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#7A3F00]" aria-hidden="true">
              air
            </span>
            <h5 className="text-base font-semibold text-[#111813]">{copy.humidityHeading}</h5>
            <span className={`font-mono text-xs tabular-nums ${mutedText}`}>
              · {locationLabel} · {copy.humidityTag} {schedule.avgHumidityPct}% avg · {copy.rainTag}{' '}
              {schedule.totalFiveDayRainMm} mm
            </span>
          </div>
          <p className={`text-sm leading-relaxed ${mutedText}`}>
            {copy.humiditySummaries[schedule.humidityAdviceKey]}
          </p>
          <ul
            className={`grid grid-cols-1 gap-3 pt-1 ${
              schedule.humidityActions.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            {schedule.humidityActions.map((actionKey) => (
              <li
                key={actionKey}
                className="flex items-start gap-2 text-xs text-[#111813] font-medium leading-snug"
              >
                <span
                  className="material-symbols-outlined text-[17px] text-[#1B4332] shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  {tipIcon(actionKey)}
                </span>
                <span>{copy.humidityTips[actionKey]}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch gap-2.5 shrink-0">
          {onDownloadPdf && (
            <button
              type="button"
              onClick={handleDownloadClick}
              className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                pdfDownloaded
                  ? 'bg-[#1B4332] text-[#f4f0e6] border-[#1B4332]'
                  : 'bg-[#E0A526] text-[#0e1410] border-[#E0A526] hover:bg-[#f0b83a]'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {pdfDownloaded ? 'check_circle' : 'picture_as_pdf'}
              </span>
              <span>{pdfDownloaded ? copy.downloadPdfDone : copy.downloadPdfBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, reminderSaved: true }))}
            className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md text-sm font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              prefs.reminderSaved
                ? 'bg-[#1B4332] text-[#f4f0e6]'
                : 'bg-[#111813] text-[#f4f0e6] hover:bg-[#1B4332]'
            }`}
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {prefs.reminderSaved ? 'check_circle' : 'alarm'}
            </span>
            <span>{prefs.reminderSaved ? copy.reminderSavedText : copy.reminderBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
