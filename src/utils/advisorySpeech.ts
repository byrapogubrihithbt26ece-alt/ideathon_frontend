import { DiagnosisResult, VillageNode } from '../data/cropData';

export type AdvisoryAudioLang = 'en' | 'hi' | 'doi';

export type AdvisorySeverity = 'high' | 'moderate' | 'low';

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface PestAdvisoryItem {
  id: string;
  severity: AdvisorySeverity;
  category: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  action: LocalizedText;
  region: LocalizedText;
}

export interface SpeechVoiceLike {
  lang: string;
  name?: string;
  localService?: boolean;
}

const PEST_NAME_HI: Record<string, string> = {
  'fall armyworm': 'फॉल आर्मीवर्म',
  'parthenium weed': 'गाजर घास (पार्थेनियम)',
  'stem borer': 'तना छेदक कीट',
  'leaf blight': 'पत्ती झुलसा रोग',
  'yellow rust': 'पीला रतुआ',
  'brown rust': 'भूरा रतुआ',
  'healthy crop': 'स्वस्थ फसल',
  'clean harvest check': 'साफ़ फसल जांच',
};

const CROP_NAME_HI: Record<string, string> = {
  maize: 'मक्का',
  wheat: 'गेहूं',
  paddy: 'धान',
  rice: 'धान',
  'maize / paddy': 'मक्का और धान',
  'wheat / paddy': 'गेहूं और धान',
  'straw logistics': 'पुआल संग्रहण',
};

const VILLAGE_NAME_HI: Record<string, string> = {
  'nagri parole': 'नगरी परोल',
  barnoti: 'बरनोटी',
  hiranagar: 'हीरानगर',
  lakhanpur: 'लखनपुर',
};

function translateTerm(value: string, dict: Record<string, string>): string {
  const key = value.trim().toLowerCase();
  return dict[key] ?? value;
}

function extractThreatLabel(threatSummary: string): string {
  const [raw] = threatSummary.split('•');
  return (raw ?? threatSummary).trim();
}

function resolveVoiceLang(lang: AdvisoryAudioLang): 'en' | 'hi' {
  return lang === 'hi' || lang === 'doi' ? 'hi' : 'en';
}

export function getSpeechLocale(lang: AdvisoryAudioLang): string {
  return resolveVoiceLang(lang) === 'hi' ? 'hi-IN' : 'en-IN';
}

export function buildHomePestAdvisories(
  diagnosis: DiagnosisResult,
  villages: VillageNode[],
  broadcastAlertText: string | null,
): PestAdvisoryItem[] {
  const items: PestAdvisoryItem[] = [];

  if (broadcastAlertText && broadcastAlertText.trim().length > 0) {
    const cleanBroadcast = broadcastAlertText.trim();
    items.push({
      id: 'officer-broadcast',
      severity: 'high',
      category: {
        en: 'Officer Broadcast',
        hi: 'कृषि अधिकारी सूचना',
      },
      title: {
        en: 'Urgent district pest advisory',
        hi: 'ज़िला स्तरीय ज़रूरी कीट चेतावनी',
      },
      summary: {
        en: cleanBroadcast,
        hi: `कृषि अधिकारी का संदेश: ${cleanBroadcast}`,
      },
      action: {
        en: 'Check affected rows early in the morning and report spread to your block officer.',
        hi: 'सुबह जल्दी खेत की प्रभावित कतारों की जांच करें और फैलाव की सूचना ब्लॉक अधिकारी को दें।',
      },
      region: {
        en: 'Kathua District HQ',
        hi: 'कठुआ ज़िला मुख्यालय',
      },
    });
  }

  const isContaminated = diagnosis.residueStatus === 'contaminated';
  const pestHi = translateTerm(diagnosis.pestName, PEST_NAME_HI);
  const cropHi = translateTerm(diagnosis.cropName, CROP_NAME_HI);
  const firstStep = diagnosis.steps[0];
  const secondStep = diagnosis.steps[1];

  const diagnosisActionEn = [firstStep?.description, secondStep?.description]
    .filter(Boolean)
    .join(' ');

  const isDefaultFallArmyworm =
    diagnosis.pestName.trim().toLowerCase() === 'fall armyworm' && isContaminated;

  items.push({
    id: `scan-${diagnosis.id}`,
    severity:
      diagnosis.severity === 'high'
        ? 'high'
        : diagnosis.severity === 'medium'
          ? 'moderate'
          : 'low',
    category: {
      en: 'Your Field Scan',
      hi: 'आपके खेत की जांच',
    },
    title: {
      en: `${diagnosis.cropName}: ${diagnosis.pestName} (${diagnosis.confidence}% match)`,
      hi: `${cropHi}: ${pestHi} (${diagnosis.confidence}% मिलान)`,
    },
    summary: {
      en: diagnosis.residueReason,
      hi: isDefaultFallArmyworm
        ? 'फॉल आर्मीवर्म और कीटनाशक छिड़काव के कारण इस फसल का अवशेष पशु चारे के लिए सुरक्षित नहीं है। इसे केवल बायोगैस या कम्पोस्ट के लिए भेजें।'
        : isContaminated
          ? `${pestHi} के असर के कारण यह फसल अवशेष पशु चारे में न मिलाएं। इसे केवल प्रमाणित बायोगैस या कम्पोस्ट केंद्र पर भेजें।`
          : `${cropHi} की यह फसल स्वस्थ और सुरक्षित है। इसका अवशेष साफ़ पुआल खरीदारों को अच्छे दाम पर बेचा जा सकता है।`,
    },
    action: {
      en:
        diagnosisActionEn ||
        (isContaminated
          ? `Route post-harvest residue safely to ${diagnosis.recommendedBuyer}.`
          : 'Keep harvested straw dry and schedule a clean pickup.'),
      hi: isDefaultFallArmyworm
        ? 'प्रभावित पत्तों में दिखाई देने वाले कीड़ों को नष्ट करें और सुबह 9 बजे से पहले 5 मिली नीम तेल प्रति लीटर पानी का छिड़काव करें। अवशेष को कठुआ बायोपावर प्लांट भेजें।'
        : isContaminated
          ? `प्रभावित कतारों को अलग चिह्नित करें और कटाई के बाद अवशेष को सुरक्षित केंद्र पर ही दें।`
          : 'सूखा और साफ़ अवशेष अलग रखें तथा समय पर पिकअप बुक करें।',
    },
    region: {
      en: diagnosis.plotLabel,
      hi: 'कठुआ • प्लॉट 4B',
    },
  });

  const activeVillages = villages.filter(
    (v) => v.riskLevel === 'high' || v.riskLevel === 'medium',
  );

  for (const village of activeVillages) {
    const threatEn = extractThreatLabel(village.threatSummary);
    const threatHi = translateTerm(threatEn, PEST_NAME_HI);
    const villageHi = translateTerm(village.name, VILLAGE_NAME_HI);
    const cropLabelHi = translateTerm(village.crop, CROP_NAME_HI);
    const isHigh = village.riskLevel === 'high';
    const isParthenium = threatEn.toLowerCase().includes('parthenium');

    items.push({
      id: `village-${village.id}`,
      severity: isHigh ? 'high' : 'moderate',
      category: {
        en: isHigh ? 'High-Risk Hotspot' : 'Watch Corridor',
        hi: isHigh ? 'उच्च जोखिम क्षेत्र' : 'निगरानी क्षेत्र',
      },
      title: {
        en: `${threatEn} alert in ${village.name} (${village.cases}\u00a0plots)`,
        hi: `${villageHi} में ${threatHi} चेतावनी (${village.cases}\u00a0खेत)`,
      },
      summary: {
        en: isParthenium
          ? `Wind corridor spread reported across ${village.cases} ${village.crop.toLowerCase()} plots near ${village.name}.`
          : `Active ${threatEn.toLowerCase()} cases reported on ${village.cases} ${village.crop.toLowerCase()} farms in ${village.name}. Risk of spread within 48 hours.`,
        hi: isParthenium
          ? `${villageHi} के पास हवा के रुख के कारण ${village.cases} खेतों में ${threatHi} फैलने की सूचना मिली है।`
          : `${villageHi} में ${cropLabelHi} के ${village.cases} खेतों में ${threatHi} के सक्रिय मामले मिले हैं। अगले 48 घंटे में फैलाव का खतरा है।`,
      },
      action: {
        en: isParthenium
          ? 'Pull flowering weeds wearing gloves before seeds drop, and do not compost mature seed heads.'
          : 'Inspect young leaf whorls before 9 AM, apply neem-based bio-spray early, and alert neighboring farmers.',
        hi: isParthenium
          ? 'बीज झड़ने से पहले दस्ताने पहनकर फूल वाली गाजर घास उखाड़ दें। पके बीजों को खुले ढेर या खाद में न डालें।'
          : 'सुबह 9 बजे से पहले कोमल पत्तियों के गोले की जांच करें, समय पर नीम आधारित जैव छिड़काव करें और पड़ोसी किसानों को सूचित करें।',
      },
      region: {
        en: `${village.name} · ${village.crop}`,
        hi: `${villageHi} · ${cropLabelHi}`,
      },
    });
  }

  if (activeVillages.length === 0) {
    items.push({
      id: 'all-clear',
      severity: 'low',
      category: {
        en: 'Regional Status',
        hi: 'क्षेत्रीय स्थिति',
      },
      title: {
        en: 'No active village pest outbreaks reported',
        hi: 'किसी भी गांव में सक्रिय कीट प्रकोप नहीं है',
      },
      summary: {
        en: 'Monitoring blocks across Kathua report low pest pressure today.',
        hi: 'कठुआ के सभी निगरानी ब्लॉकों में आज कीट का दबाव सामान्य और कम है।',
      },
      action: {
        en: 'Continue weekly morning leaf checks and keep field bunds free of weeds.',
        hi: 'हर सप्ताह सुबह पत्तियों की जांच जारी रखें और खेत की मेड़ों को खरपतवार से मुक्त रखें।',
      },
      region: {
        en: 'All Kathua Blocks',
        hi: 'सभी कठुआ ब्लॉक',
      },
    });
  }

  return items;
}

export function buildSpokenAdvisoryScript(
  advisory: PestAdvisoryItem,
  lang: AdvisoryAudioLang,
): string {
  const textLang = resolveVoiceLang(lang);
  const clean = (text: string) => text.trim().replace(/[.।]+$/g, '');
  const terminator = textLang === 'hi' ? '।' : '.';
  const actionLabel = textLang === 'hi' ? 'सलाह:' : 'Recommended action:';

  return `${clean(advisory.title[textLang])}${terminator} ${clean(advisory.summary[textLang])}${terminator} ${actionLabel} ${clean(advisory.action[textLang])}${terminator}`;
}

export function pickPreferredVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
  lang: AdvisoryAudioLang,
): T | null {
  if (!voices.length) return null;

  const effectiveLang = resolveVoiceLang(lang);
  const targetExact = getSpeechLocale(effectiveLang).toLowerCase();
  const targetPrefix = effectiveLang.toLowerCase();

  const normalize = (value: string) => value.trim().toLowerCase().replace('_', '-');

  const sortLocalFirst = (a: T, b: T) =>
    Number(Boolean(b.localService)) - Number(Boolean(a.localService));

  const exactMatches = voices
    .filter((v) => normalize(v.lang) === targetExact)
    .sort(sortLocalFirst);
  if (exactMatches.length > 0) return exactMatches[0];

  const prefixMatches = voices
    .filter((v) => {
      const n = normalize(v.lang);
      return n === targetPrefix || n.startsWith(`${targetPrefix}-`);
    })
    .sort(sortLocalFirst);
  if (prefixMatches.length > 0) return prefixMatches[0];

  return null;
}

export function hasMatchingVoice(
  voices: readonly Pick<SpeechVoiceLike, 'lang'>[],
  lang: AdvisoryAudioLang,
): boolean {
  return pickPreferredVoice(voices, lang) !== null;
}
