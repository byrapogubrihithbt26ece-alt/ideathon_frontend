import { DiagnosisResult, INITIAL_DIAGNOSIS, Language } from './cropData';

/**
 * Lightweight local user shape used in place of any external auth SDK.
 */
export interface LocalUser {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: 'buyer' | 'farmer' | 'officer';
  language?: Language;
}

export function simulateDelay(ms = 450): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const SAMPLE_DIAGNOSES: Array<Omit<DiagnosisResult, 'id' | 'imageUrl' | 'timestamp' | 'plotLabel' | 'routed'>> = [
  {
    pestName: INITIAL_DIAGNOSIS.pestName,
    confidence: INITIAL_DIAGNOSIS.confidence,
    alertTag: INITIAL_DIAGNOSIS.alertTag,
    severity: INITIAL_DIAGNOSIS.severity,
    cropName: INITIAL_DIAGNOSIS.cropName,
    residueStatus: INITIAL_DIAGNOSIS.residueStatus,
    residueReason: INITIAL_DIAGNOSIS.residueReason,
    recommendedBuyer: INITIAL_DIAGNOSIS.recommendedBuyer,
    steps: INITIAL_DIAGNOSIS.steps,
    bbox: INITIAL_DIAGNOSIS.bbox,
  },
  {
    pestName: 'Yellow Rust (Stripe Rust)',
    confidence: 89,
    alertTag: 'Fungal Alert',
    severity: 'medium',
    cropName: 'Wheat',
    residueStatus: 'contaminated',
    residueReason:
      'Residue shows yellow rust pustules and should not be used for cattle fodder. Route to biogas or controlled compost only.',
    recommendedBuyer: 'Basohli Compost Hub (2.9 km away)',
    steps: [
      {
        title: 'Inspect downwind wheat strips',
        description:
          'Check adjacent rows along the wind corridor for yellow stripe lesions on upper leaves.',
      },
      {
        title: 'Schedule preventive spray window',
        description:
          'Confirm a recommended fungicide with your local KVK and apply during calm morning hours.',
      },
      {
        title: 'Divert infected straw safely',
        description:
          'Keep affected straw out of fodder bales and send it to a biogas or compost partner.',
      },
    ],
    bbox: {
      topPct: 20,
      leftPct: 18,
      widthPct: 64,
      heightPct: 58,
    },
  },
  {
    pestName: 'Healthy Leaf',
    confidence: 96,
    alertTag: 'Verified Clean',
    severity: 'low',
    cropName: 'Paddy',
    residueStatus: 'clean',
    residueReason:
      'No active pest damage or fungal lesions detected. Residue qualifies as clean straw for paper mills and mushroom co-ops.',
    recommendedBuyer: 'Ravi Agro Paper Mill (6.8 km away)',
    steps: [
      {
        title: 'Continue weekly scouting',
        description:
          'Inspect field edges and low-lying damp patches every 5 to 7 days.',
      },
      {
        title: 'Maintain balanced irrigation',
        description:
          'Avoid standing moisture overnight during high-humidity stretches.',
      },
      {
        title: 'Prepare clean straw pickup',
        description:
          'Bale dry harvest residue for higher rates at clean-only paper and mushroom buyers.',
      },
    ],
    bbox: {
      topPct: 24,
      leftPct: 16,
      widthPct: 68,
      heightPct: 54,
    },
  },
];

let mockScanCounter = 0;

/**
 * Generates a local sample crop diagnosis matching DiagnosisResult without
 * calling any server or AI API.
 */
export function getMockDiagnosis(params: {
  imageUrl: string;
  language: Language;
  plotLabel?: string;
  lat?: number;
  lng?: number;
  accuracy?: number;
  villageId?: string;
}): DiagnosisResult {
  const template = SAMPLE_DIAGNOSES[mockScanCounter % SAMPLE_DIAGNOSES.length];
  mockScanCounter += 1;

  const plotLabel =
    params.plotLabel || `Kathua · ${template.cropName} Field Scan`;

  const localizedAlertTag =
    params.language === 'hi'
      ? template.residueStatus === 'contaminated'
        ? 'कीट अलर्ट (नमूना)'
        : 'स्वस्थ पत्ती (नमूना)'
      : params.language === 'pa'
        ? template.residueStatus === 'contaminated'
          ? 'ਕੀੜਾ ਅਲਰਟ (ਨਮੂਨਾ)'
          : 'ਸਿਹਤਮੰਦ ਪੱਤਾ (ਨਮੂਨਾ)'
        : params.language === 'doi'
          ? template.residueStatus === 'contaminated'
            ? 'कीड़ा अलर्ट (नमूना)'
            : 'सेहतमंद पत्ता (नमूना)'
          : template.alertTag;

  return {
    ...template,
    alertTag: localizedAlertTag,
    id: `diag-sample-${Date.now()}-${mockScanCounter}`,
    plotLabel,
    imageUrl: params.imageUrl,
    timestamp: 'Just now',
    routed: false,
    lat: params.lat,
    lng: params.lng,
    accuracy: params.accuracy,
    villageId: params.villageId,
  };
}

interface LocationWeatherProfile {
  maxOffsets: number[];
  minOffsets: number[];
  humidity: number[];
  precip: number[];
  prob: number[];
  wind: number[];
  gust: number[];
  codes: number[];
}

const DEFAULT_PROFILE: LocationWeatherProfile = {
  maxOffsets: [20, 21, 19, 20, 22],
  minOffsets: [11, 10, 9, 10, 12],
  humidity: [68, 79, 86, 72, 62],
  precip: [1.4, 2.8, 8.6, 0.4, 0],
  prob: [35, 58, 82, 20, 10],
  wind: [10, 14, 22, 16, 11],
  gust: [16, 21, 32, 24, 17],
  codes: [51, 53, 63, 2, 1],
};

const LOCATION_PROFILES: Record<string, LocationWeatherProfile> = {
  kathua: DEFAULT_PROFILE,
  nagri: {
    maxOffsets: [20, 20, 19, 21, 22],
    minOffsets: [11, 10, 9, 11, 12],
    humidity: [71, 82, 88, 74, 64],
    precip: [1.8, 3.4, 9.5, 0.6, 0],
    prob: [40, 62, 85, 22, 10],
    wind: [9, 12, 20, 15, 10],
    gust: [15, 19, 30, 22, 16],
    codes: [51, 55, 63, 2, 0],
  },
  barnoti: {
    maxOffsets: [19, 20, 18, 20, 21],
    minOffsets: [10, 9, 9, 10, 11],
    humidity: [69, 77, 84, 70, 60],
    precip: [1.2, 2.4, 7.2, 0.2, 0],
    prob: [30, 52, 76, 18, 8],
    wind: [13, 18, 26, 19, 14],
    gust: [20, 27, 38, 28, 21],
    codes: [51, 53, 61, 3, 1],
  },
  hiranagar: {
    maxOffsets: [21, 22, 20, 22, 23],
    minOffsets: [11, 10, 10, 11, 12],
    humidity: [63, 73, 81, 66, 56],
    precip: [0.5, 1.8, 6.0, 0, 0],
    prob: [20, 44, 68, 12, 6],
    wind: [11, 15, 21, 14, 10],
    gust: [17, 23, 31, 21, 16],
    codes: [2, 51, 61, 1, 0],
  },
  lakhanpur: {
    maxOffsets: [20, 21, 19, 21, 22],
    minOffsets: [12, 11, 10, 11, 12],
    humidity: [66, 76, 83, 68, 59],
    precip: [0.9, 2.1, 6.8, 0.2, 0],
    prob: [28, 48, 72, 16, 8],
    wind: [12, 16, 24, 17, 12],
    gust: [19, 24, 35, 25, 18],
    codes: [2, 53, 61, 2, 1],
  },
  ludhiana: {
    maxOffsets: [22, 23, 21, 22, 24],
    minOffsets: [11, 11, 10, 11, 12],
    humidity: [60, 70, 78, 62, 54],
    precip: [0.2, 1.1, 4.5, 0, 0],
    prob: [15, 36, 58, 10, 5],
    wind: [12, 16, 22, 15, 11],
    gust: [18, 24, 32, 22, 17],
    codes: [1, 2, 61, 1, 0],
  },
  karnal: {
    maxOffsets: [23, 24, 22, 23, 25],
    minOffsets: [12, 12, 11, 12, 13],
    humidity: [62, 72, 79, 64, 55],
    precip: [0.4, 1.5, 5.2, 0, 0],
    prob: [18, 40, 64, 12, 5],
    wind: [10, 14, 19, 13, 9],
    gust: [16, 21, 29, 20, 15],
    codes: [1, 3, 61, 1, 0],
  },
};

function isoDatePlus(offsetDays: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Generates a realistic 5-day Open-Meteo-shaped forecast payload locally so
 * WeatherForecastWidget and IrrigationSchedulerCard work without any backend.
 */
export function getMockWeatherPayload(locationId: string) {
  const p = LOCATION_PROFILES[locationId] ?? DEFAULT_PROFILE;
  return {
    locationId,
    fetchedAt: new Date().toISOString(),
    daily: {
      time: [0, 1, 2, 3, 4].map(isoDatePlus),
      weather_code: p.codes,
      temperature_2m_max: p.maxOffsets,
      temperature_2m_min: p.minOffsets,
      relative_humidity_2m_mean: p.humidity,
      precipitation_sum: p.precip,
      precipitation_probability_max: p.prob,
      wind_speed_10m_max: p.wind,
      wind_gusts_10m_max: p.gust,
    },
  };
}
