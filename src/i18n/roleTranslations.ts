import type { Language } from '../data/cropData';

/**
 * Role-based portal strings in English, Hindi, Punjabi, and Dogri.
 * Kept separate from cropData.ts so existing UI_COPY remains untouched.
 */
export interface RoleCopy {
  // Common
  loading: string;
  retry: string;
  errorGeneric: string;
  emptyGeneric: string;
  save: string;
  cancel: string;
  edit: string;
  close: string;
  signOut: string;
  offlineBanner: string;
  queuedActionsLabel: string;
  syncingActions: string;
  syncComplete: string;
  notAuthorizedTitle: string;
  notAuthorizedBody: string;
  goToMyHome: string;
  mainSiteLink: string;
  cleanBadge: string;
  contaminatedBadge: string;
  safeProcessingOnly: string;

  // Farmer (/farmer)
  farmerTitle: string;
  farmerNavScan: string;
  farmerNavResidue: string;
  farmerNavOffers: string;
  farmerNavAlerts: string;
  farmerScanCta: string;
  farmerMyResidueTitle: string;
  farmerNoLots: string;
  farmerOffersTitle: string;
  farmerNoOffers: string;
  farmerAccept: string;
  farmerDecline: string;
  farmerCounter: string;
  farmerCounterTitle: string;
  farmerCounterSubmit: string;
  farmerAlertsTitle: string;
  farmerSubsidiesTitle: string;
  farmerNoAlerts: string;
  farmerNoSubsidies: string;
  farmerActionQueuedOffline: string;
  farmerPriceLabel: string;
  farmerPickupLabel: string;
  farmerDistanceLabel: string;

  // Officer (/officer)
  officerTitle: string;
  officerNavHq: string;
  officerNavOutbreaks: string;
  officerNavSubsidies: string;
  officerDistrictScope: string;
  officerExportCsv: string;
  officerMarkOutbreak: string;
  officerResolve: string;
  officerResolved: string;
  officerNoOutbreaks: string;
  officerPostSubsidy: string;
  officerArchive: string;
  officerArchived: string;
  officerNoSubsidies: string;
  officerSupplyChartTitle: string;
  officerVillageChartTitle: string;
  officerRecentActivity: string;

  // Buyer (/buyer)
  buyerTitle: string;
  buyerNavMarket: string;
  buyerNavOffers: string;
  buyerNavProfile: string;
  buyerPitchPrice: string;
  buyerNoLots: string;
  buyerNoOffers: string;
  buyerRespondCounter: string;
  buyerAcceptCounter: string;
  buyerProfileTitle: string;
  buyerProfileSaved: string;
  buyerContaminatedHiddenNote: string;
  buyerAdvisoriesTitle: string;
  buyerNoAdvisories: string;
  visibleToAllLabel: string;
}

export const ROLE_COPY: Record<Language, RoleCopy> = {
  en: {
    loading: 'Loading data...',
    retry: 'Retry',
    errorGeneric: 'Something went wrong while loading data.',
    emptyGeneric: 'No records found yet.',
    save: 'Save',
    cancel: 'Cancel',
    edit: 'Edit',
    close: 'Close',
    signOut: 'Sign out',
    offlineBanner: 'You are offline — viewing cached view. Actions will sync automatically when reconnected.',
    queuedActionsLabel: 'queued offline action(s) waiting to sync',
    syncingActions: 'Syncing queued actions...',
    syncComplete: 'All offline actions synced.',
    notAuthorizedTitle: 'Not authorized',
    notAuthorizedBody: 'Your account does not have permission to open this screen. Real access control is enforced by the server.',
    goToMyHome: 'Go to my dashboard',
    mainSiteLink: 'Main site',
    cleanBadge: 'Clean',
    contaminatedBadge: 'Contaminated',
    safeProcessingOnly: 'Safe processing only (compost / biogas)',

    farmerTitle: 'Farmer Hub',
    farmerNavScan: 'Scan',
    farmerNavResidue: 'My Residue',
    farmerNavOffers: 'Offers',
    farmerNavAlerts: 'Alerts',
    farmerScanCta: 'Scan a Leaf Now',
    farmerMyResidueTitle: 'My Residue Lots',
    farmerNoLots: 'No residue lots recorded yet.',
    farmerOffersTitle: 'Buyer Price Offers',
    farmerNoOffers: 'No offers received yet for this lot.',
    farmerAccept: 'Accept',
    farmerDecline: 'Decline',
    farmerCounter: 'Counter',
    farmerCounterTitle: 'Send Counter Offer',
    farmerCounterSubmit: 'Send Counter',
    farmerAlertsTitle: 'Village Outbreak Alerts',
    farmerSubsidiesTitle: 'Official Advisories (Visible to All)',
    farmerNoAlerts: 'No active alerts for your village.',
    farmerNoSubsidies: 'No active advisories published yet.',
    farmerActionQueuedOffline: 'Saved offline — will sync automatically when you are back online.',
    farmerPriceLabel: 'Price / qtl',
    farmerPickupLabel: 'Pickup',
    farmerDistanceLabel: 'Distance',

    officerTitle: 'Government Officer HQ',
    officerNavHq: 'Office HQ',
    officerNavOutbreaks: 'Outbreaks',
    officerNavSubsidies: 'Advisories',
    officerDistrictScope: 'Assigned district',
    officerExportCsv: 'Export CSV',
    officerMarkOutbreak: 'Mark Outbreak',
    officerResolve: 'Mark Resolved',
    officerResolved: 'Resolved',
    officerNoOutbreaks: 'No outbreaks reported in your district.',
    officerPostSubsidy: 'Add Advisory',
    officerArchive: 'Archive',
    officerArchived: 'Archived',
    officerNoSubsidies: 'No advisories published yet.',
    officerSupplyChartTitle: 'Residue Supply by Status (qtl)',
    officerVillageChartTitle: 'Residue Supply by Village (qtl)',
    officerRecentActivity: 'Recent District Activity',

    buyerTitle: 'Residue Buyer Portal',
    buyerNavMarket: 'Market',
    buyerNavOffers: 'My Offers',
    buyerNavProfile: 'Profile',
    buyerPitchPrice: 'Pitch a Price',
    buyerNoLots: 'No residue lots match your current filters.',
    buyerNoOffers: 'You have not submitted any offers yet.',
    buyerRespondCounter: 'Respond to Counter',
    buyerAcceptCounter: 'Accept Counter',
    buyerProfileTitle: 'Buyer Business Profile',
    buyerProfileSaved: 'Business profile saved.',
    buyerContaminatedHiddenNote: 'Contaminated lots are hidden for clean-only buyers. Only safe-processing outlets (compost / biogas) can view them.',
    buyerAdvisoriesTitle: 'Official Advisories (Visible to All)',
    buyerNoAdvisories: 'No active advisories published yet.',
    visibleToAllLabel: 'Visible to all',
  },
  hi: {
    loading: 'डेटा लोड हो रहा है...',
    retry: 'फिर प्रयास करें',
    errorGeneric: 'डेटा लोड करने में समस्या आई।',
    emptyGeneric: 'अभी कोई रिकॉर्ड नहीं मिला।',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    edit: 'बदलें',
    close: 'बंद करें',
    signOut: 'लॉग आउट',
    offlineBanner: 'आप ऑफ़लाइन हैं — इंटरनेट लौटने पर आपके काम अपने आप सिंक हो जाएंगे।',
    queuedActionsLabel: 'ऑफ़लाइन काम सिंक होने की प्रतीक्षा में',
    syncingActions: 'ऑफ़लाइन काम सिंक हो रहे हैं...',
    syncComplete: 'सभी ऑफ़लाइन काम सिंक हो गए।',
    notAuthorizedTitle: 'अनुमति नहीं है',
    notAuthorizedBody: 'आपके खाते को यह पेज खोलने की अनुमति नहीं है। असली सुरक्षा सर्वर पर लागू होती है।',
    goToMyHome: 'मेरे डैशबोर्ड पर जाएं',
    mainSiteLink: 'मुख्य साइट',
    cleanBadge: 'साफ़',
    contaminatedBadge: 'संक्रमित',
    safeProcessingOnly: 'केवल सुरक्षित प्रसंस्करण (कम्पोस्ट / बायोगैस)',

    farmerTitle: 'किसान केंद्र',
    farmerNavScan: 'स्कैन',
    farmerNavResidue: 'मेरा अवशेष',
    farmerNavOffers: 'ऑफ़र',
    farmerNavAlerts: 'अलर्ट',
    farmerScanCta: 'अभी पत्ती स्कैन करें',
    farmerMyResidueTitle: 'मेरे फसल अवशेष लॉट',
    farmerNoLots: 'अभी कोई अवशेष लॉट दर्ज नहीं है।',
    farmerOffersTitle: 'खरीदारों के भाव ऑफ़र',
    farmerNoOffers: 'इस लॉट के लिए अभी कोई ऑफ़र नहीं आया है।',
    farmerAccept: 'स्वीकार करें',
    farmerDecline: 'अस्वीकार करें',
    farmerCounter: 'नया भाव भेजें',
    farmerCounterTitle: 'जवाबी भाव भेजें',
    farmerCounterSubmit: 'भाव भेजें',
    farmerAlertsTitle: 'गांव के कीट अलर्ट',
    farmerSubsidiesTitle: 'आधिकारिक सलाह (सभी के लिए)',
    farmerNoAlerts: 'आपके गांव के लिए कोई सक्रिय अलर्ट नहीं है।',
    farmerNoSubsidies: 'अभी कोई सक्रिय सलाह प्रकाशित नहीं हुई है।',
    farmerActionQueuedOffline: 'ऑफ़लाइन सहेजा गया — इंटरनेट जुड़ते ही सिंक हो जाएगा।',
    farmerPriceLabel: 'भाव / क्विंटल',
    farmerPickupLabel: 'पिकअप तारीख',
    farmerDistanceLabel: 'दूरी',

    officerTitle: 'सरकारी अधिकारी मुख्यालय',
    officerNavHq: 'मुख्यालय',
    officerNavOutbreaks: 'प्रकोप',
    officerNavSubsidies: 'सलाह',
    officerDistrictScope: 'आवंटित ज़िला',
    officerExportCsv: 'CSV डाउनलोड',
    officerMarkOutbreak: 'प्रकोप दर्ज करें',
    officerResolve: 'हल घोषित करें',
    officerResolved: 'हल हो गया',
    officerNoOutbreaks: 'आपके ज़िले में कोई प्रकोप दर्ज नहीं है।',
    officerPostSubsidy: 'सलाह जोड़ें',
    officerArchive: 'आर्काइव करें',
    officerArchived: 'आर्काइव किया गया',
    officerNoSubsidies: 'अभी कोई सलाह प्रकाशित नहीं है।',
    officerSupplyChartTitle: 'स्थिति के अनुसार अवशेष (क्विंटल)',
    officerVillageChartTitle: 'गांव के अनुसार अवशेष (क्विंटल)',
    officerRecentActivity: 'हाल की ज़िला गतिविधि',

    buyerTitle: 'अवशेष खरीदार पोर्टल',
    buyerNavMarket: 'बाज़ार',
    buyerNavOffers: 'मेरे ऑफ़र',
    buyerNavProfile: 'प्रोफ़ाइल',
    buyerPitchPrice: 'भाव लगाएं',
    buyerNoLots: 'फ़िल्टर के अनुसार कोई अवशेष लॉट नहीं मिला।',
    buyerNoOffers: 'आपने अभी कोई ऑफ़र नहीं भेजा है।',
    buyerRespondCounter: 'जवाबी भाव पर उत्तर दें',
    buyerAcceptCounter: 'जवाबी भाव मानें',
    buyerProfileTitle: 'व्यवसाय प्रोफ़ाइल',
    buyerProfileSaved: 'व्यवसाय प्रोफ़ाइल सहेजी गई।',
    buyerContaminatedHiddenNote: 'साफ़ अवशेष लेने वाले खरीदारों को संक्रमित लॉट नहीं दिखाए जाते। केवल कम्पोस्ट/बायोगैस केंद्र इन्हें देख सकते हैं।',
    buyerAdvisoriesTitle: 'आधिकारिक सलाह (सभी के लिए)',
    buyerNoAdvisories: 'अभी कोई सक्रिय सलाह प्रकाशित नहीं हुई है।',
    visibleToAllLabel: 'सभी के लिए दृश्यमान',
  },
  pa: {
    loading: 'ਡਾਟਾ ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...',
    retry: 'ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
    errorGeneric: 'ਡਾਟਾ ਲੋਡ ਕਰਨ ਵਿੱਚ ਮੁਸ਼ਕਲ ਆਈ।',
    emptyGeneric: 'ਹਾਲੇ ਕੋਈ ਰਿਕਾਰਡ ਨਹੀਂ ਮਿਲਿਆ।',
    save: 'ਸੇਵ ਕਰੋ',
    cancel: 'ਰੱਦ ਕਰੋ',
    edit: 'ਬਦਲੋ',
    close: 'ਬੰਦ ਕਰੋ',
    signOut: 'ਲੌਗ ਆਊਟ',
    offlineBanner: 'ਤੁਸੀਂ ਔਫਲਾਈਨ ਹੋ — ਨੈੱਟਵਰਕ ਆਉਣ ਤੇ ਤੁਹਾਡੇ ਕੰਮ ਆਪਣੇ ਆਪ ਸਿੰਕ ਹੋ ਜਾਣਗੇ।',
    queuedActionsLabel: 'ਔਫਲਾਈਨ ਕੰਮ ਸਿੰਕ ਹੋਣ ਦੀ ਉਡੀਕ ਵਿੱਚ',
    syncingActions: 'ਔਫਲਾਈਨ ਕੰਮ ਸਿੰਕ ਹੋ ਰਹੇ ਹਨ...',
    syncComplete: 'ਸਾਰੇ ਔਫਲਾਈਨ ਕੰਮ ਸਿੰਕ ਹੋ ਗਏ।',
    notAuthorizedTitle: 'ਇਜਾਜ਼ਤ ਨਹੀਂ ਹੈ',
    notAuthorizedBody: 'ਤੁਹਾਡੇ ਖਾਤੇ ਨੂੰ ਇਹ ਪੰਨਾ ਖੋਲ੍ਹਣ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਹੈ। ਅਸਲ ਸੁਰੱਖਿਆ ਸਰਵਰ ਤੇ ਲਾਗੂ ਹੁੰਦੀ ਹੈ।',
    goToMyHome: 'ਮੇਰੇ ਡੈਸ਼ਬੋਰਡ ਤੇ ਜਾਓ',
    mainSiteLink: 'ਮੁੱਖ ਸਾਈਟ',
    cleanBadge: 'ਸਾਫ਼',
    contaminatedBadge: 'ਦੂਸ਼ਿਤ',
    safeProcessingOnly: 'ਸਿਰਫ਼ ਸੁਰੱਖਿਅਤ ਪ੍ਰੋਸੈਸਿੰਗ (ਕੰਪੋਸਟ / ਬਾਇਓਗੈਸ)',

    farmerTitle: 'ਕਿਸਾਨ ਹੱਬ',
    farmerNavScan: 'ਸਕੈਨ',
    farmerNavResidue: 'ਮੇਰੀ ਪਰਾਲੀ',
    farmerNavOffers: 'ਆਫ਼ਰ',
    farmerNavAlerts: 'ਅਲਰਟ',
    farmerScanCta: 'ਹੁਣੇ ਪੱਤਾ ਸਕੈਨ ਕਰੋ',
    farmerMyResidueTitle: 'ਮੇਰੇ ਪਰਾਲੀ ਲਾਟ',
    farmerNoLots: 'ਹਾਲੇ ਕੋਈ ਪਰਾਲੀ ਲਾਟ ਦਰਜ ਨਹੀਂ ਹੈ।',
    farmerOffersTitle: 'ਖਰੀਦਦਾਰਾਂ ਦੇ ਭਾਅ ਆਫ਼ਰ',
    farmerNoOffers: 'ਇਸ ਲਾਟ ਲਈ ਹਾਲੇ ਕੋਈ ਆਫ਼ਰ ਨਹੀਂ ਆਇਆ।',
    farmerAccept: 'ਮਨਜ਼ੂਰ ਕਰੋ',
    farmerDecline: 'ਰੱਦ ਕਰੋ',
    farmerCounter: 'ਨਵਾਂ ਭਾਅ ਭੇਜੋ',
    farmerCounterTitle: 'ਜਵਾਬੀ ਭਾਅ ਭੇਜੋ',
    farmerCounterSubmit: 'ਭਾਅ ਭੇਜੋ',
    farmerAlertsTitle: 'ਪਿੰਡ ਦੇ ਕੀੜੇ ਅਲਰਟ',
    farmerSubsidiesTitle: 'ਅਧਿਕਾਰਤ ਸਲਾਹਾਂ (ਸਭ ਲਈ)',
    farmerNoAlerts: 'ਤੁਹਾਡੇ ਪਿੰਡ ਲਈ ਕੋਈ ਸਰਗਰਮ ਅਲਰਟ ਨਹੀਂ ਹੈ।',
    farmerNoSubsidies: 'ਹਾਲੇ ਕੋਈ ਸਰਗਰਮ ਸਲਾਹ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਈ।',
    farmerActionQueuedOffline: 'ਔਫਲਾਈਨ ਸੇਵ ਹੋਇਆ — ਨੈੱਟਵਰਕ ਆਉਣ ਤੇ ਸਿੰਕ ਹੋ ਜਾਵੇਗਾ।',
    farmerPriceLabel: 'ਭਾਅ / ਕੁਇੰਟਲ',
    farmerPickupLabel: 'ਪਿਕਅਪ ਮਿਤੀ',
    farmerDistanceLabel: 'ਦੂਰੀ',

    officerTitle: 'ਸਰਕਾਰੀ ਅਫ਼ਸਰ ਮੁੱਖ ਦਫ਼ਤਰ',
    officerNavHq: 'ਮੁੱਖ ਦਫ਼ਤਰ',
    officerNavOutbreaks: 'ਫੈਲਾਅ',
    officerNavSubsidies: 'ਸਲਾਹਾਂ',
    officerDistrictScope: 'ਨਿਰਧਾਰਤ ਜ਼ਿਲ੍ਹਾ',
    officerExportCsv: 'CSV ਐਕਸਪੋਰਟ',
    officerMarkOutbreak: 'ਫੈਲਾਅ ਦਰਜ ਕਰੋ',
    officerResolve: 'ਹੱਲ ਐਲਾਨੋ',
    officerResolved: 'ਹੱਲ ਹੋਇਆ',
    officerNoOutbreaks: 'ਤੁਹਾਡੇ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਕੋਈ ਫੈਲਾਅ ਦਰਜ ਨਹੀਂ ਹੈ।',
    officerPostSubsidy: 'ਸਲਾਹ ਜੋੜੋ',
    officerArchive: 'ਆਰਕਾਈਵ',
    officerArchived: 'ਆਰਕਾਈਵ ਹੋਇਆ',
    officerNoSubsidies: 'ਹਾਲੇ ਕੋਈ ਸਲਾਹ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੈ।',
    officerSupplyChartTitle: 'ਸਥਿਤੀ ਅਨੁਸਾਰ ਪਰਾਲੀ (ਕੁਇੰਟਲ)',
    officerVillageChartTitle: 'ਪਿੰਡ ਅਨੁਸਾਰ ਪਰਾਲੀ (ਕੁਇੰਟਲ)',
    officerRecentActivity: 'ਤਾਜ਼ਾ ਜ਼ਿਲ੍ਹਾ ਗਤੀਵਿਧੀ',

    buyerTitle: 'ਪਰਾਲੀ ਖਰੀਦਦਾਰ ਪੋਰਟਲ',
    buyerNavMarket: 'ਮੰਡੀ',
    buyerNavOffers: 'ਮੇਰੇ ਆਫ਼ਰ',
    buyerNavProfile: 'ਪ੍ਰੋਫ਼ਾਈਲ',
    buyerPitchPrice: 'ਭਾਅ ਦਿਓ',
    buyerNoLots: 'ਫਿਲਟਰ ਅਨੁਸਾਰ ਕੋਈ ਲਾਟ ਨਹੀਂ ਮਿਲਿਆ।',
    buyerNoOffers: 'ਤੁਸੀਂ ਹਾਲੇ ਕੋਈ ਆਫ਼ਰ ਨਹੀਂ ਦਿੱਤਾ।',
    buyerRespondCounter: 'ਜਵਾਬੀ ਭਾਅ ਦਾ ਉੱਤਰ',
    buyerAcceptCounter: 'ਜਵਾਬੀ ਭਾਅ ਮੰਨੋ',
    buyerProfileTitle: 'ਵਪਾਰ ਪ੍ਰੋਫ਼ਾਈਲ',
    buyerProfileSaved: 'ਵਪਾਰ ਪ੍ਰੋਫ਼ਾਈਲ ਸੇਵ ਹੋ ਗਈ।',
    buyerContaminatedHiddenNote: 'ਸਾਫ਼ ਪਰਾਲੀ ਲੈਣ ਵਾਲੇ ਖਰੀਦਦਾਰਾਂ ਨੂੰ ਦੂਸ਼ਿਤ ਲਾਟ ਨਹੀਂ ਦਿਖਦੇ। ਸਿਰਫ਼ ਕੰਪੋਸਟ / ਬਾਇਓਗੈਸ ਕੇਂਦਰ ਵੇਖ ਸਕਦੇ ਹਨ।',
    buyerAdvisoriesTitle: 'ਅਧਿਕਾਰਤ ਸਲਾਹਾਂ (ਸਭ ਲਈ)',
    buyerNoAdvisories: 'ਹਾਲੇ ਕੋਈ ਸਰਗਰਮ ਸਲਾਹ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਈ।',
    visibleToAllLabel: 'ਸਭ ਲਈ ਦਿਖਾਈ ਦੇਣ ਵਾਲੀ',
  },
  doi: {
    loading: 'डेटा लोड होआ करदा ऐ...',
    retry: 'फ्ही कोशिश करो',
    errorGeneric: 'डेटा लोड करने च दिक्कत आई।',
    emptyGeneric: 'हून कोई रिकॉर्ड नेईं लब्भा।',
    save: 'सेव करो',
    cancel: 'रद्द करो',
    edit: 'बदलो',
    close: 'बंद करो',
    signOut: 'लॉग आउट',
    offlineBanner: 'तुस ऑफ़लाइन ओ — नेटवर्क औणे पर तुंदे कम्म आपे सिंक होई जांङन।',
    queuedActionsLabel: 'ऑफ़लाइन कम्म सिंक होणे दी उडीक च',
    syncingActions: 'ऑफ़लाइन कम्म सिंक होआ करदे न...',
    syncComplete: 'सारे ऑफ़लाइन कम्म सिंक होई गे।',
    notAuthorizedTitle: 'अनुमति नेईं ऐ',
    notAuthorizedBody: 'तुंदे खाते गी एह पेज खोलने दी अनुमति नेईं ऐ। असली सुरक्षा सर्वर पर लागू होंदी ऐ।',
    goToMyHome: 'मेरे डैशबोर्ड पर जाओ',
    mainSiteLink: 'मुख्य साइट',
    cleanBadge: 'साफ',
    contaminatedBadge: 'संक्रमित',
    safeProcessingOnly: 'सिर्फ़ सुरक्षित प्रसंस्करण (कम्पोस्ट / बायोगैस)',

    farmerTitle: 'किसान केंद्र',
    farmerNavScan: 'स्कैन',
    farmerNavResidue: 'मेरा अवशेष',
    farmerNavOffers: 'ऑफ़र',
    farmerNavAlerts: 'अलर्ट',
    farmerScanCta: 'हून पत्ता स्कैन करो',
    farmerMyResidueTitle: 'मेरे फसल अवशेष लॉट',
    farmerNoLots: 'हून कोई अवशेष लॉट दर्ज नेईं ऐ।',
    farmerOffersTitle: 'खरीदारें दे भाव ऑफ़र',
    farmerNoOffers: 'इस लॉट आस्तै हून कोई ऑफ़र नेईं आया ऐ।',
    farmerAccept: 'मंजूर करो',
    farmerDecline: 'रद्द करो',
    farmerCounter: 'नमां भाव भेजो',
    farmerCounterTitle: 'जवाबी भाव भेजो',
    farmerCounterSubmit: 'भाव भेजो',
    farmerAlertsTitle: 'ग्रांऽ दे कीड़े अलर्ट',
    farmerSubsidiesTitle: 'आधिकारिक सलाह (सब आस्तै)',
    farmerNoAlerts: 'तुंदे ग्रांऽ आस्तै कोई सक्रिय अलर्ट नेईं ऐ।',
    farmerNoSubsidies: 'हून कोई सक्रिय सलाह नेईं ऐ।',
    farmerActionQueuedOffline: 'ऑफ़लाइन सेव होई गेआ — नेटवर्क औणे पर सिंक होग।',
    farmerPriceLabel: 'भाव / क्विंटल',
    farmerPickupLabel: 'पिकअप तरीक',
    farmerDistanceLabel: 'दूरी',

    // TODO: Review regional Dogri phrasing for official government HQ terms
    officerTitle: 'सरकारी अधिकारी मुख्यालय',
    officerNavHq: 'मुख्यालय',
    officerNavOutbreaks: 'फैलाव',
    officerNavSubsidies: 'सलाह',
    officerDistrictScope: 'आवंटित ज़िला',
    officerExportCsv: 'CSV डाउनलोड',
    officerMarkOutbreak: 'फैलाव दर्ज करो',
    officerResolve: 'हल घोषित करो',
    officerResolved: 'हल होई गेआ',
    officerNoOutbreaks: 'तुंदे ज़िले च कोई फैलाव दर्ज नेईं ऐ।',
    officerPostSubsidy: 'सलाह जोड़ो',
    officerArchive: 'आर्काइव',
    officerArchived: 'आर्काइव होई गेआ',
    officerNoSubsidies: 'हून कोई सलाह नेईं ऐ।',
    officerSupplyChartTitle: 'स्थिति अनुसार अवशेष (क्विंटल)',
    officerVillageChartTitle: 'ग्रांऽ अनुसार अवशेष (क्विंटल)',
    officerRecentActivity: 'ताज़ी ज़िला गतिविधि',

    // TODO: Review regional Dogri phrasing for buyer portal terms
    buyerTitle: 'अवशेष खरीदार पोर्टल',
    buyerNavMarket: 'मंडी',
    buyerNavOffers: 'मेरे ऑफ़र',
    buyerNavProfile: 'प्रोफ़ाइल',
    buyerPitchPrice: 'भाव लाओ',
    buyerNoLots: 'फ़िल्टर अनुसार कोई लॉट नेईं लब्भा।',
    buyerNoOffers: 'तुस हून कोई ऑफ़र नेईं भेज्या।',
    buyerRespondCounter: 'जवाबी भाव दा उत्तर',
    buyerAcceptCounter: 'जवाबी भाव मन्नो',
    buyerProfileTitle: 'व्यवसाय प्रोफ़ाइल',
    buyerProfileSaved: 'व्यवसाय प्रोफ़ाइल सेव होई गेई।',
    buyerContaminatedHiddenNote: 'साफ अवशेष लैणे आले खरीदारें गी संक्रमित लॉट नेईं दिसदे। सिर्फ़ कम्पोस्ट / बायोगैस केंद्र दिक्खी सकदे न।',
    buyerAdvisoriesTitle: 'आधिकारिक सलाह (सब आस्तै)',
    buyerNoAdvisories: 'हून कोई सक्रिय सलाह नेईं ऐ।',
    visibleToAllLabel: 'सब आस्तै दृश्यमान',
  },
};
