export type Language = 'en' | 'hi' | 'pa' | 'doi';

export type AppScreen =
  | 'farmer-home'
  | 'ai-diagnosis'
  | 'spread-map'
  | 'residue-market'
  | 'officer-dashboard';

export interface DiagnosisStep {
  title: string;
  description: string;
}

export interface DiagnosisResult {
  id: string;
  pestName: string;
  confidence: number;
  alertTag: string;
  severity: 'high' | 'medium' | 'low';
  cropName: string;
  plotLabel: string;
  imageUrl: string;
  timestamp: string;
  residueStatus: 'contaminated' | 'clean';
  residueReason: string;
  recommendedBuyer: string;
  steps: DiagnosisStep[];
  bbox: {
    topPct: number;
    leftPct: number;
    widthPct: number;
    heightPct: number;
  };
  routed?: boolean;
  routedBuyerName?: string;
  lat?: number;
  lng?: number;
  accuracy?: number;
  villageId?: string;
}

export interface ResidueBuyer {
  id: string;
  name: string;
  shortName: string;
  location: string;
  material: string;
  category: 'biomass' | 'paper' | 'mushroom' | 'compost';
  etaMinutes: number;
  distanceKm: number;
  ratePerQtl: number;
  tagLabel: string;
  tagVariant: 'warning' | 'success';
  icon: string;
  iconColorClass: string;
  contactPhone: string;
  monthlyCapacityTons: number;
  acceptsContaminated: boolean;
}

export interface BioInputProduct {
  id: string;
  name: string;
  subtitle: string;
  etaMinutes: number;
  packSize: string;
  ratePerBag: number;
  tagLabel: string;
  icon: string;
  fpoPartner: string;
}

export interface ScheduledOrder {
  id: string;
  mode: 'sell' | 'buy';
  itemName: string;
  plot: string;
  quantityLabel: string;
  estimatedAmount: number;
  etaMinutes: number;
  status: 'Confirmed' | 'Dispatched' | 'Collected';
  createdAt: string;
}

export interface VillageNode {
  id: string;
  name: string;
  mapLabel: string;
  threatSummary: string;
  riskLabel: string;
  riskLevel: 'high' | 'medium' | 'safe' | 'hub';
  cases: number;
  crop: string;
  cx: number;
  cy: number;
  ringRadius: number;
  dotRadius: number;
  labelX: number;
  labelY: number;
  labelWidth: number;
  strokeColor: string;
  fillColor: string;
  cleanTons: number;
  farmersCount: number;
  latLng: string;
  lat: number;
  lng: number;
}

export interface VillageAlertRecord {
  id: string;
  village: string;
  threat: string;
  farmsAffected: number;
  severity: 'High' | 'Moderate' | 'Resolved';
  advisorySent: boolean;
  reportedAt: string;
  residueFate: 'Compost / Biogas Only' | 'Verified Clean';
}

export interface BroadcastLog {
  id: string;
  targetCluster: string;
  advisory: string;
  recipients: number;
  sentAt: string;
}

export interface FpoPartner {
  id: string;
  name: string;
  block: string;
  leadName: string;
  activeFarmers: number;
  cleanResidueTons: number;
  equipment: string;
  phone: string;
}

export const STITCH_IMAGES = {
  textureBg: '/src/assets/images/bg_scanner_leaves_1797705122743.jpg',
  maizeFieldPreface: '/src/assets/images/hero_wheat_golden_hour_1797703631676.jpg',
  fallArmywormLeaf: '/src/assets/images/specimen_maize_leaf_1797705368284.jpg',
  kathuaBasemap: '/src/assets/images/gis_kathua_aerial_1797705364917.jpg',
};

/* Original documentary hero photography generated locally for fast offline/PWA loading */
export const EDITORIAL_HERO_IMAGES = {
  wheatField: '/src/assets/images/hero_wheat_golden_hour_1797703631676.jpg',
  leafCloseup: '/src/assets/images/hero_leaf_closeup_1797703632080.jpg',
};

export const LANGUAGE_OPTIONS: { id: Language; short: string; label: string }[] = [
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'hi', short: 'हिं', label: 'हिंदी' },
  { id: 'pa', short: 'ਪੰ', label: 'ਪੰਜਾਬੀ' },
  { id: 'doi', short: 'डो', label: 'डोगरी' },
];

export const UI_COPY: Record<
  Language,
  {
    locationBadge: string;
    weatherClear: string;
    soilHumidity: string;
    windSpeed: string;
    prefaceKicker: string;
    greeting: string;
    greetingSub: string;
    heroHeadline: string;
    heroSubline: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    scanTitle: string;
    scanDesc: string;
    healthTitle: string;
    residueTitle: string;
    navHome: string;
    navScan: string;
    navMap: string;
    navMarket: string;
    diagnosisTitle: string;
    offlineAi: string;
    treatmentTitle: string;
    treatmentSub: string;
    listen: string;
    playing: string;
    pickupHeading: string;
    pickupSub: string;
    sellTab: string;
    buyTab: string;
    speechLocale: string;
    statOfflineTitle: string;
    statOfflineDesc: string;
    statAlertsTitle: string;
    statAlertsDesc: string;
    statMarketTitle: string;
    statMarketDesc: string;
    contaminatedBannerTitle: string;
    contaminatedBannerBody: string;
    blockedBuyerBadge: string;
    blockedBuyerReason: string;
    blockedOrderError: string;
    approxBoxLabel: string;
    aiDisclaimer: string;
    savedOfflineMsg: string;
    rateLimitError: string;
    gpsDetecting: string;
    gpsManualLabel: string;
    gpsSelectVillage: string;
    onlineLabel: string;
    offlineLabel: string;
    loginLabel: string;
    demoModeLabel: string;
    offlineCaptureNote: string;
  }
> = {
  en: {
    locationBadge: 'Kathua, J&K • Offline Capture',
    weatherClear: '29°C Clear',
    soilHumidity: '68% Soil Humidity',
    windSpeed: '12 km/h',
    prefaceKicker: 'KATHUA FIELD PREFACE • PLOT 4B',
    greeting: 'Living Soil, Healthy Harvest',
    greetingSub:
      'Examine leaves gently in morning light to protect your maize crop and certify clean post-harvest residue.',
    heroHeadline: 'See the threat early. Turn the harvest into value.',
    heroSubline:
      'Snap a leaf. Get a diagnosis. Know where your residue can go.',
    heroPrimaryCta: 'Scan a leaf',
    heroSecondaryCta: 'Find residue buyers',
    scanTitle: 'Scan Leaf or Weed',
    scanDesc: 'Offline capture • AI analysis when online',
    healthTitle: 'My Field Health',
    residueTitle: 'Post-Harvest Residue Tag',
    navHome: 'Home',
    navScan: 'Scan',
    navMap: 'Spread Map',
    navMarket: 'Residue Market',
    diagnosisTitle: 'AI Diagnosis',
    offlineAi: 'Offline Capture',
    treatmentTitle: 'Step-by-Step Treatment',
    treatmentSub: 'Kathua Advisory • Hindi / Dogri / EN',
    listen: 'Listen',
    playing: 'Playing Audio...',
    pickupHeading: 'Pickup in 45 mins',
    pickupSub: 'Farmgate Loader • Plot 4B, Nagri Block',
    sellTab: 'Sell Residue',
    buyTab: 'Buy Bio-Inputs',
    speechLocale: 'en-IN',
    statOfflineTitle: 'Offline capture',
    statOfflineDesc:
      'Save leaf photos without signal; AI analysis runs automatically when you are back online.',
    statAlertsTitle: 'Village alerts',
    statAlertsDesc:
      'Live pest spread tracking across J&K, Punjab, and Haryana blocks.',
    statMarketTitle: 'Residue marketplace',
    statMarketDesc:
      'Direct pickup routing for clean straw and compost-safe stover.',
    contaminatedBannerTitle: 'Contaminated residue routing active',
    contaminatedBannerBody:
      'Your latest scan is marked contaminated. Residue can only go to compost or biogas outlets; clean-only buyers are disabled below.',
    blockedBuyerBadge: 'Blocked: contaminated residue',
    blockedBuyerReason:
      'Accepts clean, pesticide-free residue only. Route to biogas or compost instead.',
    blockedOrderError:
      'Order blocked: contaminated residue can only be routed to compost or biogas buyers.',
    approxBoxLabel: 'Approximate area (AI estimate)',
    aiDisclaimer:
      'AI-generated advice. Confirm with your local agriculture officer or KVK before applying any pesticide.',
    savedOfflineMsg: 'Saved offline, will analyze when connected',
    rateLimitError:
      'Too many scan requests right now. Please wait a minute and try again.',
    gpsDetecting: 'Detecting field GPS...',
    gpsManualLabel: 'Select village',
    gpsSelectVillage: 'GPS unavailable — choose your nearest village',
    onlineLabel: 'Online',
    offlineLabel: 'Offline',
    loginLabel: 'Sign in',
    demoModeLabel: 'Demo mode (not synced)',
    offlineCaptureNote:
      'Offline capture ready · Gemini analysis runs when back online',
  },
  hi: {
    locationBadge: 'कठुआ, J&K • ऑफ़लाइन फोटो सेव',
    weatherClear: '29°C साफ़',
    soilHumidity: '68% मिट्टी नमी',
    windSpeed: '12 km/h',
    prefaceKicker: 'कठुआ खेत परिचय • प्लॉट 4B',
    greeting: 'जीवंत मिट्टी, स्वस्थ फसल',
    greetingSub:
      'मक्का की फसल बचाने और फसल अवशेष को सुरक्षित प्रमाणित करने के लिए सुबह की रोशनी में पत्तियों की जांच करें।',
    heroHeadline: 'खतरे को समय पर पहचानें। फसल अवशेष से आमदनी बनाएं।',
    heroSubline:
      'पत्ती की फोटो लें। तुरंत जांच पाएं। जानें आपका अवशेष कहां बिकेगा।',
    heroPrimaryCta: 'पत्ती स्कैन करें',
    heroSecondaryCta: 'खरीदार खोजें',
    scanTitle: 'पत्ती या खरपतवार स्कैन करें',
    scanDesc: 'ऑफ़लाइन फोटो सेव • इंटरनेट पर AI जांच',
    healthTitle: 'मेरे खेत का स्वास्थ्य',
    residueTitle: 'फसल अवशेष टैग',
    navHome: 'होम',
    navScan: 'स्कैन',
    navMap: 'फैलाव मैप',
    navMarket: 'अवशेष बाज़ार',
    diagnosisTitle: 'AI निदान',
    offlineAi: 'ऑफ़लाइन सेव',
    treatmentTitle: 'चरण-दर-चरण उपचार',
    treatmentSub: 'कठुआ सलाह • हिंदी / डोगरी / EN',
    listen: 'सुनें',
    playing: 'चल रहा है...',
    pickupHeading: '45 मिनट में पिकअप',
    pickupSub: 'फार्मगेट लोडर • प्लॉट 4B, नगरी ब्लॉक',
    sellTab: 'अवशेष बेचें',
    buyTab: 'जैव-उत्पाद खरीदें',
    speechLocale: 'hi-IN',
    statOfflineTitle: 'ऑफ़लाइन फोटो कैप्चर',
    statOfflineDesc:
      'बिना नेटवर्क फोटो सेव करें; इंटरनेट लौटने पर AI जांच अपने-आप चल जाएगी।',
    statAlertsTitle: 'गांव अलर्ट',
    statAlertsDesc:
      'जम्मू-कश्मीर, पंजाब और हरियाणा में कीट फैलाव की सीधी सूचना।',
    statMarketTitle: 'अवशेष बाज़ार',
    statMarketDesc:
      'साफ़ पराली और बायोगैस योग्य अवशेष के लिए सीधा पिकअप।',
    contaminatedBannerTitle: 'संक्रमित अवशेष नियम लागू',
    contaminatedBannerBody:
      'ताज़ा जांच में अवशेष संक्रमित पाया गया है। इसे केवल कम्पोस्ट या बायोगैस केंद्र पर भेजा जा सकता है; साफ़ अवशेष खरीदार नीचे बंद हैं।',
    blockedBuyerBadge: 'रोका गया: संक्रमित अवशेष',
    blockedBuyerReason:
      'यह खरीदार केवल साफ़ और कीटनाशक-मुक्त अवशेष लेता है। बायोगैस या कम्पोस्ट चुनें।',
    blockedOrderError:
      'ऑर्डर रोका गया: संक्रमित अवशेष केवल कम्पोस्ट या बायोगैस खरीदारों को भेजा जा सकता है।',
    approxBoxLabel: 'अनुमानित क्षेत्र (AI अनुमान)',
    aiDisclaimer:
      'यह AI द्वारा दी गई सलाह है। किसी भी कीटनाशक के उपयोग से पहले स्थानीय कृषि अधिकारी या KVK से पुष्टि करें।',
    savedOfflineMsg: 'ऑफ़लाइन सहेजा गया, इंटरनेट जुड़ते ही विश्लेषण होगा',
    rateLimitError:
      'अभी बहुत अधिक स्कैन अनुरोध आए हैं। कृपया एक मिनट प्रतीक्षा करके फिर प्रयास करें।',
    gpsDetecting: 'खेत की GPS लोकेशन मिल रही है...',
    gpsManualLabel: 'गांव चुनें',
    gpsSelectVillage: 'GPS उपलब्ध नहीं — नज़दीकी गांव चुनें',
    onlineLabel: 'ऑनलाइन',
    offlineLabel: 'ऑफ़लाइन',
    loginLabel: 'लॉग इन',
    demoModeLabel: 'डेमो मोड (सिंक नहीं)',
    offlineCaptureNote:
      'ऑफ़लाइन फोटो सेव तैयार · इंटरनेट जुड़ने पर AI विश्लेषण होगा',
  },
  pa: {
    locationBadge: 'ਕਠੂਆ, J&K • ਔਫਲਾਈਨ ਫੋਟੋ ਸੇਵ',
    weatherClear: '29°C ਸਾਫ਼',
    soilHumidity: '68% ਮਿੱਟੀ ਨਮੀ',
    windSpeed: '12 km/h',
    prefaceKicker: 'ਕਠੂਆ ਖੇਤ ਜਾਣ-ਪਛਾਣ • ਪਲਾਟ 4B',
    greeting: 'ਜੀਵੰਤ ਮਿੱਟੀ, ਸਿਹਤਮੰਦ ਫ਼ਸਲ',
    greetingSub:
      'ਮੱਕੀ ਦੀ ਫ਼ਸਲ ਦੀ ਰੱਖਿਆ ਅਤੇ ਸਾਫ਼ ਪਰਾਲੀ ਪ੍ਰਮਾਣਿਤ ਕਰਨ ਲਈ ਸਵੇਰ ਦੀ ਰੌਸ਼ਨੀ ਵਿੱਚ ਪੱਤਿਆਂ ਦੀ ਜਾਂਚ ਕਰੋ।',
    heroHeadline: 'ਖ਼ਤਰੇ ਨੂੰ ਵੇਲੇ ਸਿਰ ਪਛਾਣੋ। ਫ਼ਸਲ ਦੀ ਪਰਾਲੀ ਤੋਂ ਕਮਾਈ ਕਰੋ।',
    heroSubline:
      'ਪੱਤੇ ਦੀ ਫੋਟੋ ਖਿੱਚੋ। ਤੁਰੰਤ ਜਾਂਚ ਪਾਓ। ਜਾਣੋ ਤੁਹਾਡੀ ਪਰਾਲੀ ਕਿੱਥੇ ਜਾਵੇਗੀ।',
    heroPrimaryCta: 'ਪੱਤਾ ਸਕੈਨ ਕਰੋ',
    heroSecondaryCta: 'ਖਰੀਦਦਾਰ ਲੱਭੋ',
    scanTitle: 'ਪੱਤਾ ਜਾਂ ਨਦੀਨ ਸਕੈਨ ਕਰੋ',
    scanDesc: 'ਔਫਲਾਈਨ ਫੋਟੋ ਸੇਵ • ਇੰਟਰਨੈੱਟ ਤੇ AI ਜਾਂਚ',
    healthTitle: 'ਮੇਰੇ ਖੇਤ ਦੀ ਸਿਹਤ',
    residueTitle: 'ਪਰਾਲੀ ਸੁਰੱਖਿਆ ਟੈਗ',
    navHome: 'ਹੋਮ',
    navScan: 'ਸਕੈਨ',
    navMap: 'ਫੈਲਾਅ ਨਕਸ਼ਾ',
    navMarket: 'ਪਰਾਲੀ ਮੰਡੀ',
    diagnosisTitle: 'AI ਜਾਂਚ',
    offlineAi: 'ਔਫਲਾਈਨ ਸੇਵ',
    treatmentTitle: 'ਕਦਮ-ਦਰ-ਕਦਮ ਇਲਾਜ',
    treatmentSub: 'ਕਠੂਆ ਸਲਾਹ • ਹਿੰਦੀ / ਡੋਗਰੀ / EN',
    listen: 'ਸੁਣੋ',
    playing: 'ਆਡੀਓ ਚੱਲ ਰਿਹਾ ਹੈ...',
    pickupHeading: '45 ਮਿੰਟਾਂ ਵਿੱਚ ਪਿਕਅਪ',
    pickupSub: 'ਫਾਰਮਗੇਟ ਲੋਡਰ • ਪਲਾਟ 4B, ਨਗਰੀ ਬਲਾਕ',
    sellTab: 'ਪਰਾਲੀ ਵੇਚੋ',
    buyTab: 'ਜੈਵਿਕ ਖਾਦ ਖਰੀਦੋ',
    speechLocale: 'pa-IN',
    statOfflineTitle: 'ਔਫਲਾਈਨ ਫੋਟੋ ਕੈਪਚਰ',
    statOfflineDesc:
      'ਬਿਨਾਂ ਨੈੱਟਵਰਕ ਫੋਟੋ ਸੇਵ ਕਰੋ; ਇੰਟਰਨੈੱਟ ਆਉਣ ਤੇ AI ਜਾਂਚ ਆਪਣੇ ਆਪ ਹੋ ਜਾਵੇਗੀ।',
    statAlertsTitle: 'ਪਿੰਡ ਅਲਰਟ',
    statAlertsDesc:
      'ਜੰਮੂ-ਕਸ਼ਮੀਰ, ਪੰਜਾਬ ਤੇ ਹਰਿਆਣਾ ਵਿੱਚ ਕੀੜੇ ਫੈਲਾਅ ਦੀ ਤਾਜ਼ਾ ਜਾਣਕਾਰੀ।',
    statMarketTitle: 'ਪਰਾਲੀ ਮੰਡੀ',
    statMarketDesc:
      'ਸਾਫ਼ ਪਰਾਲੀ ਅਤੇ ਬਾਇਓਗੈਸ ਯੋਗ ਅਵਸ਼ੇਸ਼ ਲਈ ਸਿੱਧਾ ਪਿਕਅਪ।',
    contaminatedBannerTitle: 'ਦੂਸ਼ਿਤ ਪਰਾਲੀ ਨਿਯਮ ਲਾਗੂ',
    contaminatedBannerBody:
      'ਤਾਜ਼ੀ ਜਾਂਚ ਵਿੱਚ ਪਰਾਲੀ ਦੂਸ਼ਿਤ ਪਾਈ ਗਈ ਹੈ। ਇਹ ਸਿਰਫ਼ ਕੰਪੋਸਟ ਜਾਂ ਬਾਇਓਗੈਸ ਕੇਂਦਰਾਂ ਤੇ ਹੀ ਜਾ ਸਕਦੀ ਹੈ; ਸਾਫ਼ ਪਰਾਲੀ ਵਾਲੇ ਖਰੀਦਦਾਰ ਬੰਦ ਹਨ।',
    blockedBuyerBadge: 'ਰੋਕਿਆ ਗਿਆ: ਦੂਸ਼ਿਤ ਪਰਾਲੀ',
    blockedBuyerReason:
      'ਸਿਰਫ਼ ਸਾਫ਼ ਅਤੇ ਕੀਟਨਾਸ਼ਕ-ਮੁਕਤ ਪਰਾਲੀ ਲੈਂਦੇ ਹਨ। ਬਾਇਓਗੈਸ ਜਾਂ ਕੰਪੋਸਟ ਚੁਣੋ।',
    blockedOrderError:
      'ਆਰਡਰ ਰੋਕਿਆ ਗਿਆ: ਦੂਸ਼ਿਤ ਪਰਾਲੀ ਸਿਰਫ਼ ਕੰਪੋਸਟ ਜਾਂ ਬਾਇਓਗੈਸ ਖਰੀਦਦਾਰਾਂ ਨੂੰ ਭੇਜੀ ਜਾ ਸਕਦੀ ਹੈ।',
    approxBoxLabel: 'ਅੰਦਾਜ਼ਨ ਖੇਤਰ (AI ਅਨੁਮਾਨ)',
    aiDisclaimer:
      'ਇਹ AI ਦੀ ਸਲਾਹ ਹੈ। ਕੋਈ ਵੀ ਕੀਟਨਾਸ਼ਕ ਵਰਤਣ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਸਥਾਨਕ ਖੇਤੀਬਾੜੀ ਅਫ਼ਸਰ ਜਾਂ KVK ਨਾਲ ਪੁਸ਼ਟੀ ਕਰੋ।',
    savedOfflineMsg: 'ਔਫਲਾਈਨ ਸੇਵ ਹੋ ਗਿਆ, ਨੈੱਟਵਰਕ ਆਉਣ ਤੇ ਵਿਸ਼ਲੇਸ਼ਣ ਹੋਵੇਗਾ',
    rateLimitError:
      'ਹੁਣ ਬਹੁਤ ਜ਼ਿਆਦਾ ਸਕੈਨ ਬੇਨਤੀਆਂ ਆਈਆਂ ਹਨ। ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਮਿੰਟ ਉਡੀਕ ਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
    gpsDetecting: 'ਖੇਤ ਦੀ GPS ਲੋਕੇਸ਼ਨ ਲੱਭੀ ਜਾ ਰਹੀ ਹੈ...',
    gpsManualLabel: 'ਪਿੰਡ ਚੁਣੋ',
    gpsSelectVillage: 'GPS ਉਪਲਬਧ ਨਹੀਂ — ਨੇੜਲਾ ਪਿੰਡ ਚੁਣੋ',
    onlineLabel: 'ਔਨਲਾਈਨ',
    offlineLabel: 'ਔਫਲਾਈਨ',
    loginLabel: 'ਸਾਈਨ ਇਨ',
    demoModeLabel: 'ਡੈਮੋ ਮੋਡ (ਸਿੰਕ ਨਹੀਂ)',
    offlineCaptureNote:
      'ਔਫਲਾਈਨ ਫੋਟੋ ਸੇਵ ਤਿਆਰ · ਨੈੱਟਵਰਕ ਆਉਣ ਤੇ AI ਜਾਂਚ ਹੋਵੇਗੀ',
  },
  doi: {
    locationBadge: 'कठुआ, J&K • ऑफ़लाइन फोटो सेव',
    weatherClear: '29°C साफ़',
    soilHumidity: '68% मिट्टी नमी',
    windSpeed: '12 km/h',
    prefaceKicker: 'कठुआ खेत परिचय • प्लॉट 4B',
    greeting: 'जींदी मिट्टी, सेहतमंद फसल',
    greetingSub:
      'मक्की दी फसल बचाणे ते साफ पराली प्रमाणित करने आस्तै सवेरे दी लोअ च पत्तें दी जांच करो।',
    heroHeadline: 'खतरे गी बखत सिर पछाणो। फसल दे अवशेष कन्ने कमाई करो।',
    heroSubline:
      'पत्ते दी फोटो खिच्चो। फौरन जांच पाओ। जाणो तुंदी पराली कुत्थे जांदी ऐ।',
    heroPrimaryCta: 'पत्ता स्कैन करो',
    heroSecondaryCta: 'खरीदार तुप्पो',
    scanTitle: 'पत्ता जां घाह् स्कैन करो',
    scanDesc: 'ऑफ़लाइन फोटो सेव • इंटरनेट पर AI जांच',
    healthTitle: 'मेरे खेत दी सेहत',
    residueTitle: 'पराली सुरक्षा टैग',
    navHome: 'होम',
    navScan: 'स्कैन',
    navMap: 'फैलाव नक्शा',
    navMarket: 'अवशेष मंडी',
    diagnosisTitle: 'AI जांच',
    offlineAi: 'ऑफ़लाइन सेव',
    treatmentTitle: 'कदम-दर-कदम इलाज',
    treatmentSub: 'कठुआ सलाह • हिंदी / डोगरी / EN',
    listen: 'सुणो',
    playing: 'आवाज़ चलदी ऐ...',
    pickupHeading: '45 मिंट च पिकअप',
    pickupSub: 'फार्मगेट लोडर • प्लॉट 4B, नगरी ब्लॉक',
    sellTab: 'अवशेष बेचो',
    buyTab: 'जैव-खाद खरीदो',
    speechLocale: 'hi-IN',
    statOfflineTitle: 'ऑफ़लाइन फोटो सेव',
    statOfflineDesc:
      'बिना नेटवर्क फोटो सेव करो; इंटरनेट औणे पर AI जांच आपे होई जांदी ऐ।',
    statAlertsTitle: 'ग्रांऽ अलर्ट',
    statAlertsDesc:
      'जम्मू-कश्मीर, पंजाब ते हरियाणा च कीड़े फैलाव दी सीधी खबर।',
    statMarketTitle: 'अवशेष मंडी',
    statMarketDesc:
      'साफ पराली ते बायोगैस जोगा अवशेष आस्तै सीधा पिकअप।',
    contaminatedBannerTitle: 'संक्रमित पराली नियम लागू',
    contaminatedBannerBody:
      'ताज़ी जांच च पराली संक्रमित लब्भी ऐ। एह सिर्फ़ कम्पोस्ट जां बायोगैस केंद्र पर ई जाई सकदी ऐ; साफ अवशेष खरीदार थल्ले बंद न।',
    blockedBuyerBadge: 'रोकेया गेआ: संक्रमित पराली',
    blockedBuyerReason:
      'एह खरीदार सिर्फ़ साफ ते कीटनाशक-मुक्त पराली लैंदा ऐ। बायोगैस जां कम्पोस्ट चुणो।',
    blockedOrderError:
      'ऑर्डर रोकेया गेआ: संक्रमित पराली सिर्फ़ कम्पोस्ट जां बायोगैस खरीदारें गी भेजी जाई सकदी ऐ।',
    approxBoxLabel: 'अंदाज़न थाहर (AI अनुमान)',
    aiDisclaimer:
      'एह AI द्वारा दित्ती सलाह ऐ। कुसै बी कीटनाशक दा इस्तेमाल करने शा पैह्ले स्थानीय कृषि अधिकारी जां KVK कन्नै पक्का करो।',
    savedOfflineMsg: 'ऑफ़लाइन सेव होई गेआ, नेटवर्क औणे पर जांच होग',
    rateLimitError:
      'हून बड़े सारे स्कैन अनुरोध आए न। किरपा करिये इक मिंट रूकिये फ्ही कोशिश करो।',
    gpsDetecting: 'खेत दी GPS लोकेशन लब्भी जांदी ऐ...',
    gpsManualLabel: 'ग्रांऽ चुणो',
    gpsSelectVillage: 'GPS उपलब्ध नेईं — नेड़ला ग्रांऽ चुणो',
    onlineLabel: 'ऑनलाइन',
    offlineLabel: 'ऑफ़लाइन',
    loginLabel: 'लॉग इन',
    demoModeLabel: 'डेमो मोड (सिंक नेईं)',
    offlineCaptureNote:
      'ऑफ़लाइन फोटो सेव तैयार · नेटवर्क औणे पर AI जांच होग',
  },
};

export const INITIAL_DIAGNOSIS: DiagnosisResult = {
  id: 'diag-kathua-4b',
  pestName: 'Fall Armyworm',
  confidence: 94,
  alertTag: 'Invasive Pest Alert',
  severity: 'high',
  cropName: 'Maize',
  plotLabel: 'Kathua • Plot 4B Maize',
  imageUrl: STITCH_IMAGES.fallArmywormLeaf,
  timestamp: '2h ago',
  residueStatus: 'contaminated',
  residueReason:
    'This crop residue cannot be sold for cattle feed due to Fall Armyworm infestation and pesticide treatment.',
  recommendedBuyer: 'Kathua BioPower Plant (3.2 km away)',
  steps: [
    {
      title: 'Isolate affected whorl rows',
      description:
        'Hand-crush visible larvae and mark infected plants with a cloth flag.',
    },
    {
      title: 'Apply Neem Oil or Emamectin',
      description:
        'Spray 5 ml neem oil per liter directly into leaf whorls before 9 AM.',
    },
    {
      title: 'Do not feed stover to livestock',
      description:
        'Post-spray residue is unsafe for cattle fodder; route to biogas below.',
    },
  ],
  bbox: {
    topPct: 23,
    leftPct: 14,
    widthPct: 74,
    heightPct: 62,
  },
  routed: false,
};

export const RESIDUE_BUYERS: ResidueBuyer[] = [
  {
    id: 'kathua-biopower',
    name: 'Kathua BioPower Plant',
    shortName: 'Kathua BioPower',
    location: 'Nagri Rd • Maize',
    material: 'Maize Stover & Stalks',
    category: 'biomass',
    etaMinutes: 45,
    distanceKm: 3.2,
    ratePerQtl: 340,
    tagLabel: 'Biogas Safe',
    tagVariant: 'warning',
    icon: 'bolt',
    iconColorClass: 'text-light-secondary',
    contactPhone: '+91 94191 44210',
    monthlyCapacityTons: 620,
    acceptsContaminated: true,
  },
  {
    id: 'ravi-paper-mill',
    name: 'Ravi Agro Paper Mill',
    shortName: 'Ravi Paper Mill',
    location: 'Lakhanpur • Straw',
    material: 'Clean Wheat & Rice Straw',
    category: 'paper',
    etaMinutes: 75,
    distanceKm: 6.8,
    ratePerQtl: 410,
    tagLabel: 'Clean Only',
    tagVariant: 'success',
    icon: 'description',
    iconColorClass: 'text-light-primary',
    contactPhone: '+91 94191 58302',
    monthlyCapacityTons: 890,
    acceptsContaminated: false,
  },
  {
    id: 'shivalik-mushroom',
    name: 'Shivalik Mushroom Co-op',
    shortName: 'Shivalik Mushroom',
    location: 'Barnoti • Paddy',
    material: 'Pesticide-Free Paddy Straw',
    category: 'mushroom',
    etaMinutes: 55,
    distanceKm: 4.5,
    ratePerQtl: 380,
    tagLabel: 'Clean Only',
    tagVariant: 'success',
    icon: 'eco',
    iconColorClass: 'text-light-primary',
    contactPhone: '+91 94192 21780',
    monthlyCapacityTons: 210,
    acceptsContaminated: false,
  },
  {
    id: 'basohli-compost',
    name: 'Basohli Compost Hub',
    shortName: 'Basohli Compost Hub',
    location: 'Hiranagar • Mixed',
    material: 'Mixed & Infested Residue',
    category: 'compost',
    etaMinutes: 35,
    distanceKm: 2.9,
    ratePerQtl: 260,
    tagLabel: 'Compost Only',
    tagVariant: 'warning',
    icon: 'compost',
    iconColorClass: 'text-light-secondary',
    contactPhone: '+91 94191 77419',
    monthlyCapacityTons: 340,
    acceptsContaminated: true,
  },
];

export const BIO_INPUT_PRODUCTS: BioInputProduct[] = [
  {
    id: 'trichoderma-compost',
    name: 'Trichoderma Bio-Compost',
    subtitle: 'Soil Enrichment',
    etaMinutes: 30,
    packSize: '50 kg',
    ratePerBag: 280,
    tagLabel: 'FPO Verified',
    icon: 'compost',
    fpoPartner: 'FPO Bio-Store',
  },
  {
    id: 'neem-cake-pellets',
    name: 'Neem Cake Pellets',
    subtitle: 'Larvae Control',
    etaMinutes: 45,
    packSize: '25 kg',
    ratePerBag: 320,
    tagLabel: 'Pest Shield',
    icon: 'pest_control',
    fpoPartner: 'Kathua Krishi Kendra',
  },
  {
    id: 'decomposer-capsules',
    name: 'Pusa Bio-Decomposer',
    subtitle: 'Rapid Stubble Breakdown',
    etaMinutes: 40,
    packSize: '4-pack',
    ratePerBag: 120,
    tagLabel: 'Zero Burn',
    icon: 'science',
    fpoPartner: 'Hiranagar Agri Co-op',
  },
  {
    id: 'vermi-gold',
    name: 'Shivalik Vermicompost',
    subtitle: 'Organic Humus Booster',
    etaMinutes: 50,
    packSize: '40 kg',
    ratePerBag: 240,
    tagLabel: 'FPO Verified',
    icon: 'eco',
    fpoPartner: 'Barnoti FPO Store',
  },
];

/*
 * Approximate WGS84 coordinates for Kathua district village clusters (please verify in the field):
 * - Nagri Parole: 32.3912, 75.5024
 * - Barnoti:      32.3698, 75.5418
 * - Hiranagar:    32.4510, 75.2741
 * - Lakhanpur:    32.3645, 75.6055
 */
export const INITIAL_VILLAGE_NODES: VillageNode[] = [
  {
    id: 'nagri-parole',
    name: 'Nagri Parole',
    mapLabel: 'Nagri Parole (11)',
    threatSummary: 'Fall Armyworm • 11 Farms',
    riskLabel: 'High Risk • 48h Spread',
    riskLevel: 'high',
    cases: 11,
    crop: 'Maize',
    cx: 230,
    cy: 195,
    ringRadius: 30,
    dotRadius: 12,
    labelX: 168,
    labelY: 152,
    labelWidth: 124,
    strokeColor: '#BA1A1A',
    fillColor: '#BA1A1A',
    cleanTons: 64,
    farmersCount: 186,
    latLng: '32.3912° N, 75.5024° E',
    lat: 32.3912,
    lng: 75.5024,
  },
  {
    id: 'barnoti',
    name: 'Barnoti',
    mapLabel: 'Barnoti (7)',
    threatSummary: 'Parthenium Weed • 7 Plots',
    riskLabel: 'Amber Zone • Wind Corridor',
    riskLevel: 'medium',
    cases: 7,
    crop: 'Maize / Paddy',
    cx: 445,
    cy: 290,
    ringRadius: 28,
    dotRadius: 12,
    labelX: 398,
    labelY: 248,
    labelWidth: 94,
    strokeColor: '#D97706',
    fillColor: '#D97706',
    cleanTons: 128,
    farmersCount: 156,
    latLng: '32.3698° N, 75.5418° E',
    lat: 32.3698,
    lng: 75.5418,
  },
  {
    id: 'hiranagar',
    name: 'Hiranagar',
    mapLabel: 'Hiranagar (Clean)',
    threatSummary: 'Verified Clean Residue • 142 t',
    riskLabel: 'Low Risk • Biomass Ready',
    riskLevel: 'safe',
    cases: 0,
    crop: 'Wheat / Paddy',
    cx: 285,
    cy: 410,
    ringRadius: 24,
    dotRadius: 11,
    labelX: 225,
    labelY: 368,
    labelWidth: 120,
    strokeColor: '#1B4332',
    fillColor: '#1B4332',
    cleanTons: 142,
    farmersCount: 248,
    latLng: '32.4510° N, 75.2741° E',
    lat: 32.451,
    lng: 75.2741,
  },
  {
    id: 'lakhanpur',
    name: 'Lakhanpur',
    mapLabel: 'Lakhanpur Hub',
    threatSummary: 'Paper Mill Collection Hub',
    riskLabel: 'Active Pickup Corridor',
    riskLevel: 'hub',
    cases: 0,
    crop: 'Straw Logistics',
    cx: 575,
    cy: 365,
    ringRadius: 0,
    dotRadius: 11,
    labelX: 520,
    labelY: 324,
    labelWidth: 110,
    strokeColor: '#274E3D',
    fillColor: '#274E3D',
    cleanTons: 94,
    farmersCount: 112,
    latLng: '32.3645° N, 75.6055° E',
    lat: 32.3645,
    lng: 75.6055,
  },
];

export const INITIAL_ALERTS: VillageAlertRecord[] = [
  {
    id: 'ALT-101',
    village: 'Nagri Parole (Plot 4B Cluster)',
    threat: 'Fall Armyworm',
    farmsAffected: 11,
    severity: 'High',
    advisorySent: true,
    reportedAt: '2h ago',
    residueFate: 'Compost / Biogas Only',
  },
  {
    id: 'ALT-102',
    village: 'Barnoti East Corridor',
    threat: 'Parthenium Weed',
    farmsAffected: 7,
    severity: 'Moderate',
    advisorySent: false,
    reportedAt: '5h ago',
    residueFate: 'Compost / Biogas Only',
  },
  {
    id: 'ALT-103',
    village: 'Hiranagar Block Sector 2',
    threat: 'Clean Harvest Check',
    farmsAffected: 0,
    severity: 'Resolved',
    advisorySent: true,
    reportedAt: 'Yesterday',
    residueFate: 'Verified Clean',
  },
  {
    id: 'ALT-104',
    village: 'Janglote North Belt',
    threat: 'Stem Borer Watch',
    farmsAffected: 3,
    severity: 'Moderate',
    advisorySent: false,
    reportedAt: 'Yesterday',
    residueFate: 'Compost / Biogas Only',
  },
];

export const INITIAL_ORDERS: ScheduledOrder[] = [
  {
    id: 'PKP-4082',
    mode: 'sell',
    itemName: 'Kathua BioPower Plant',
    plot: 'Plot 4B • Maize Stover (Contaminated)',
    quantityLabel: '20 qtl',
    estimatedAmount: 6800,
    etaMinutes: 45,
    status: 'Confirmed',
    createdAt: 'Today, 08:40 AM',
  },
  {
    id: 'PKP-4079',
    mode: 'sell',
    itemName: 'Ravi Agro Paper Mill',
    plot: 'Plot 2A • Wheat Straw (Verified Clean)',
    quantityLabel: '35 qtl',
    estimatedAmount: 14350,
    etaMinutes: 75,
    status: 'Dispatched',
    createdAt: 'Yesterday',
  },
];

export const FPO_PARTNERS: FpoPartner[] = [
  {
    id: 'fpo-1',
    name: 'Nagri Kisan Producer Co.',
    block: 'Nagri Parole',
    leadName: 'Rakesh Sharma',
    activeFarmers: 186,
    cleanResidueTons: 124,
    equipment: '2 Balers • 1 Happy Seeder',
    phone: '+91 94191 33402',
  },
  {
    id: 'fpo-2',
    name: 'Shivalik Agro Collective',
    block: 'Barnoti',
    leadName: 'Gurpreet Kaur',
    activeFarmers: 156,
    cleanResidueTons: 162,
    equipment: '3 Balers • 2 Tractor Loaders',
    phone: '+91 94192 88210',
  },
  {
    id: 'fpo-3',
    name: 'Hiranagar Green Harvest FPO',
    block: 'Hiranagar',
    leadName: 'Kuldeep Singh',
    activeFarmers: 248,
    cleanResidueTons: 142,
    equipment: '4 Super Seeders • Weighbridge',
    phone: '+91 94191 61209',
  },
  {
    id: 'fpo-4',
    name: 'Ravi Border Biomass Hub',
    block: 'Lakhanpur',
    leadName: 'Manoj Verma',
    activeFarmers: 112,
    cleanResidueTons: 94,
    equipment: 'Chopper & Moisture Meter Station',
    phone: '+91 94191 49511',
  },
];
