import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DiagnosisResult,
  INITIAL_DIAGNOSIS,
  INITIAL_VILLAGE_NODES,
  Language,
  UI_COPY,
  VillageNode,
} from '../data/cropData';
import { SafeImage } from './SafeImage';
import { WebPage } from './WebLayout';
import {
  AdvisoryForecastSnapshot,
  WeatherForecastWidget,
} from './WeatherForecastWidget';
import { downloadFieldReportPdf } from '../utils/pdfReport';
import { EditorialBackdrop } from './EditorialBackdrop';
import { findNearestVillage } from '../utils/geo';
import { getMockDiagnosis, simulateDelay } from '../data/mockServices';

interface WebScannerPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  diagnosis: DiagnosisResult;
  scanHistory: DiagnosisResult[];
  villages?: VillageNode[];
  isOnline?: boolean;
  onQueueOfflineScan?: (scan: {
    imageBase64: string;
    language: Language;
    lat?: number;
    lng?: number;
    accuracy?: number;
    villageId?: string;
    plotLabel?: string;
  }) => void;
  onDiagnosisUpdate: (result: DiagnosisResult, isNewScan?: boolean) => void;
  onRouteToBuyer: (buyerId: string) => void;
  onNavigate: (page: WebPage) => void;
}

interface CapturedLocation {
  lat?: number;
  lng?: number;
  accuracy?: number;
  villageId?: string;
  villageName?: string;
}

function requestGpsPosition(timeoutMs = 10000): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation unavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: timeoutMs,
      maximumAge: 60000,
    });
  });
}

export function WebScannerPage({
  language,
  onLanguageChange: _onLanguageChange,
  diagnosis,
  scanHistory,
  villages = INITIAL_VILLAGE_NODES,
  isOnline = true,
  onQueueOfflineScan,
  onDiagnosisUpdate,
  onRouteToBuyer,
  onNavigate,
}: WebScannerPageProps) {
  const t = UI_COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<
    'idle' | 'detecting' | 'resolved' | 'unavailable'
  >('idle');
  const [capturedCoords, setCapturedCoords] = useState<{
    lat: number;
    lng: number;
    accuracy?: number;
  } | null>(null);
  const [selectedVillageId, setSelectedVillageId] = useState<string>(
    villages[0]?.id ?? 'nagri-parole',
  );
  const [advisorySnapshot, setAdvisorySnapshot] =
    useState<AdvisoryForecastSnapshot | null>(null);
  const [pdfSaved, setPdfSaved] = useState(false);

  const handleAdvisorySnapshot = useCallback((next: AdvisoryForecastSnapshot) => {
    setAdvisorySnapshot(next);
  }, []);

  const handleDownloadPdf = useCallback(() => {
    downloadFieldReportPdf({
      diagnosis,
      locationLabel: advisorySnapshot?.locationLabel ?? 'Kathua, J&K',
      forecastDays: advisorySnapshot?.forecastDays ?? [],
      forecastSource: advisorySnapshot?.forecastSource ?? 'unavailable',
      forecastFetchedAt: advisorySnapshot?.forecastFetchedAt ?? null,
      crop: advisorySnapshot?.crop ?? 'wheat',
      soil: advisorySnapshot?.soil ?? 'loam',
      autoAdjust: advisorySnapshot?.autoAdjust ?? true,
    });
    setPdfSaved(true);
    window.setTimeout(() => setPdfSaved(false), 3000);
  }, [diagnosis, advisorySnapshot]);

  const isContaminated = diagnosis.residueStatus === 'contaminated';
  const isSample = diagnosis.id === INITIAL_DIAGNOSIS.id;
  const showBoundingBox = diagnosis.confidence >= 60;

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [diagnosis.id]);

  const handleToggleListen = () => {
    if (isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      return;
    }

    const spokenText = `${diagnosis.pestName}. ${diagnosis.confidence} percent confidence. ${diagnosis.steps
      .map((s, idx) => `Step ${idx + 1}: ${s.title}. ${s.description}`)
      .join(' ')} ${diagnosis.residueReason} ${t.aiDisclaimer}`;

    setIsPlaying(true);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = t.speechLocale;
      utterance.rate = 0.96;
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const resolveScanLocation = useCallback(async (): Promise<CapturedLocation> => {
    setGpsStatus('detecting');
    try {
      const pos = await requestGpsPosition(10000);
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const accuracy = Math.round(pos.coords.accuracy);
      setCapturedCoords({ lat, lng, accuracy });
      setGpsStatus('resolved');

      const nearestMatch = findNearestVillage(lat, lng, villages);
      if (nearestMatch) {
        const nearest = nearestMatch.village;
        setSelectedVillageId(nearest.id);
        return {
          lat,
          lng,
          accuracy,
          villageId: nearest.id,
          villageName: nearest.name,
        };
      }
      return { lat, lng, accuracy };
    } catch {
      setCapturedCoords(null);
      setGpsStatus('unavailable');
      const fallback = villages.find((v) => v.id === selectedVillageId) ?? villages[0];
      return fallback
        ? { villageId: fallback.id, villageName: fallback.name }
        : {};
    }
  }, [villages, selectedVillageId]);

  const queueForOfflineAnalysis = useCallback(
    async (dataUrl: string, loc: CapturedLocation) => {
      const plotLabel = `${loc.villageName ?? 'Kathua'} · Offline Scan`;
      onQueueOfflineScan?.({
        imageBase64: dataUrl,
        language,
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        villageId: loc.villageId,
        plotLabel,
      });
      setOfflineNotice(t.savedOfflineMsg);
    },
    [language, t.savedOfflineMsg, onQueueOfflineScan],
  );

  const analyzeImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setScanError('Please select a JPEG, PNG, or WebP crop leaf image.');
      return;
    }

    setScanError(null);
    setOfflineNotice(null);
    setIsAnalyzing(true);

    let dataUrl = '';
    let loc: CapturedLocation = {};

    try {
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.readAsDataURL(file);
      });

      loc = await resolveScanLocation();

      const currentlyOffline =
        !isOnline || (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (currentlyOffline) {
        await queueForOfflineAnalysis(dataUrl, loc);
        return;
      }

      await simulateDelay(550);
      const villageLabel = loc.villageName ?? 'Kathua';
      const newResult = getMockDiagnosis({
        imageUrl: dataUrl,
        language,
        plotLabel: `${villageLabel} · Field Scan`,
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        villageId: loc.villageId,
      });

      onDiagnosisUpdate(newResult, true);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to analyze leaf photo.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRouteClick = () => {
    const buyerId = isContaminated ? 'kathua-biopower' : 'ravi-paper-mill';
    const buyerLabel = isContaminated
      ? 'Kathua BioPower Plant (3.2 km) • ₹340/qtl'
      : 'Ravi Agro Paper Mill (6.8 km) • ₹410/qtl';

    onDiagnosisUpdate(
      {
        ...diagnosis,
        routed: true,
        routedBuyerName: buyerLabel,
      },
      false,
    );
    onRouteToBuyer(buyerId);
    onNavigate('market');
  };

  const selectedVillageObj = villages.find((v) => v.id === selectedVillageId);

  return (
    <div className="relative w-full min-h-[calc(100vh-4rem)] text-light-on-surface">
      <EditorialBackdrop imageSrc="/src/assets/images/bg_scanner_leaves_1797705122743.jpg" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-10">
        {/* Page Header Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/15 text-[#f4f0e6]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-label text-[#f4f0e6]/80 mb-2">
              <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
              <span>{diagnosis.plotLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{t.offlineAi}</span>
              <span aria-hidden="true"> · </span>
              <span>{diagnosis.timestamp}</span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-semibold leading-tight text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {t.diagnosisTitle} &amp; Residue Routing
            </h1>
            <p className="text-xs text-[#e2dfd3]/80 mt-1.5">{t.offlineCaptureNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isSample && (
              <button
                type="button"
                onClick={() => onDiagnosisUpdate(INITIAL_DIAGNOSIS, false)}
                className="px-3.5 py-2 rounded-md border border-white/25 bg-black/40 backdrop-blur-md font-label text-label-md text-[#f4f0e6] hover:border-[#E0A526] cursor-pointer"
              >
                Reset to Sample
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Leaf Viewer + Bounding Box + Dropzone */}
          <section aria-label="Captured leaf analysis" className="lg:col-span-7 flex flex-col gap-5">
            <div className="relative rounded-lg overflow-hidden border border-white/20 shadow-xl bg-[#0e1410]">
              <SafeImage
                src={diagnosis.imageUrl}
                alt={`Captured ${diagnosis.cropName} leaf showing ${diagnosis.pestName}`}
                fallbackIcon="psychiatry"
                fallbackLabel={`${diagnosis.cropName} Leaf Specimen`}
                className="w-full h-[340px] sm:h-[420px] object-cover block"
              />

              {/* Solid Alert Badge */}
              <div className="absolute top-4 left-4">
                <span
                  role="status"
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full font-label shadow-sm ${
                    isContaminated
                      ? 'bg-light-error text-light-on-error'
                      : 'bg-light-primary text-light-on-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isContaminated ? 'warning' : 'verified'}
                  </span>
                  <span className="font-label text-label-md whitespace-nowrap">
                    {diagnosis.alertTag}
                  </span>
                </span>
              </div>

              {/* AI Bounding Box Overlay — hidden when confidence < 60 */}
              {showBoundingBox && (
                <div
                  style={{
                    top: `${diagnosis.bbox.topPct}%`,
                    left: `${diagnosis.bbox.leftPct}%`,
                    width: `${diagnosis.bbox.widthPct}%`,
                    height: `${diagnosis.bbox.heightPct}%`,
                  }}
                  className={`absolute border-2 rounded-sm pointer-events-none ${
                    isContaminated ? 'border-light-error' : 'border-light-primary'
                  }`}
                >
                  <div
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-br-sm max-w-full flex-wrap ${
                      isContaminated
                        ? 'bg-light-error text-light-on-error'
                        : 'bg-light-primary text-light-on-primary'
                    }`}
                  >
                    <span className="font-label text-label-md">{diagnosis.pestName}</span>
                    <span className="font-mono text-mono-md tabular-nums">
                      {diagnosis.confidence}% Confidence
                    </span>
                  </div>
                  <div className="mt-1 px-2 py-0.5 inline-block rounded-sm bg-black/75 text-[#f4f0e6] text-[11px] font-medium">
                    {t.approxBoxLabel}
                  </div>
                </div>
              )}

              {isAnalyzing && (
                <div className="absolute inset-0 bg-light-on-surface/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-light-surface">
                  <span
                    className="material-symbols-outlined text-[36px] animate-spin"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>
                  <span className="font-title text-title-lg">
                    {gpsStatus === 'detecting' ? t.gpsDetecting : 'Analyzing leaf photo...'}
                  </span>
                </div>
              )}
            </div>

            {/* Drag-and-Drop / Upload Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) analyzeImageFile(dropped);
              }}
              className={`rounded-lg border-2 border-dashed p-6 flex flex-col gap-4 transition-colors backdrop-blur-md shadow-lg ${
                isDragging
                  ? 'border-[#E0A526] bg-[#faf7f0]'
                  : 'border-[#111813]/25 bg-[#faf7f0]/94'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      add_a_photo
                    </span>
                  </div>
                  <div>
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Scan another crop leaf or weed
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Drop a JPEG, PNG, or WebP photo here or capture from your camera.
                    </p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) analyzeImageFile(f);
                  }}
                  className="hidden"
                  aria-label="Upload or capture crop leaf photo"
                />
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-tertiary disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isAnalyzing ? 'Analyzing...' : 'Upload Photo'}
                </button>
              </div>

              {/* GPS Status & Manual Village Fallback Dropdown */}
              <div className="pt-3 border-t border-[#111813]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#343f36]">
                  <span className="material-symbols-outlined text-[16px] text-[#1B4332]" aria-hidden="true">
                    {gpsStatus === 'resolved' ? 'my_location' : 'location_on'}
                  </span>
                  {gpsStatus === 'detecting' && <span>{t.gpsDetecting}</span>}
                  {gpsStatus === 'resolved' && capturedCoords && (
                    <span className="font-mono">
                      GPS: {capturedCoords.lat.toFixed(4)}, {capturedCoords.lng.toFixed(4)}
                      {capturedCoords.accuracy ? ` (±${capturedCoords.accuracy}m)` : ''}
                      {selectedVillageObj ? ` · ${selectedVillageObj.name}` : ''}
                    </span>
                  )}
                  {gpsStatus === 'unavailable' && (
                    <span className="text-[#9a3412] font-medium">{t.gpsSelectVillage}</span>
                  )}
                  {gpsStatus === 'idle' && (
                    <span>
                      Fallback village: <strong>{selectedVillageObj?.name ?? 'Kathua'}</strong>
                    </span>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#111813]">
                  <span className="whitespace-nowrap">{t.gpsManualLabel}:</span>
                  <select
                    value={selectedVillageId}
                    onChange={(e) => setSelectedVillageId(e.target.value)}
                    className="rounded border border-[#111813]/25 bg-white px-2.5 py-1.5 text-xs text-[#111813]"
                    aria-label={t.gpsManualLabel}
                  >
                    {villages.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {offlineNotice && (
              <div
                role="status"
                className="rounded-md bg-[#fff8e6] text-[#5c3d00] border border-[#E0A526] px-4 py-3 font-body text-body-md flex items-center gap-2.5"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  cloud_off
                </span>
                <span>{offlineNotice}</span>
              </div>
            )}

            {scanError && (
              <div
                role="alert"
                className="rounded-md bg-light-error-container text-light-on-error-container border border-light-error px-4 py-3 font-body text-body-md"
              >
                {scanError}
              </div>
            )}
          </section>

          {/* Right Column: Step-by-Step Treatment + Residue Fate Routing */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Step-by-Step Treatment Card */}
            <section
              aria-label="Regional treatment advice"
              className="rounded-lg bg-[#faf7f0]/94 backdrop-blur-md border border-[#111813]/15 shadow-lg p-6 flex flex-col gap-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    {t.treatmentTitle}
                  </h2>
                  <p className="font-label text-label-md text-light-on-surface-variant">
                    {t.treatmentSub}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleListen}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-tertiary transition-colors shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {isPlaying ? 'pause_circle' : 'volume_up'}
                  </span>
                  <span className="whitespace-nowrap">
                    {isPlaying ? t.playing : t.listen}
                  </span>
                </button>
              </div>

              <ol className="flex flex-col gap-4">
                {diagnosis.steps.map((step, index) => (
                  <li key={step.title} className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-mono-md flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                      {index + 1}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-title text-title-md text-light-on-surface">
                        {step.title}
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {step.description}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Required AI Disclaimer */}
              <div
                role="note"
                className="rounded-md border border-[#D97706]/50 bg-[#fff8e6] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#5c3d00] leading-relaxed"
              >
                <span
                  className="material-symbols-outlined text-[16px] text-[#b45309] shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  info
                </span>
                <span>{t.aiDisclaimer}</span>
              </div>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className={`w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-md border text-sm font-semibold transition-colors cursor-pointer ${
                  pdfSaved
                    ? 'bg-[#1B4332] text-[#f4f0e6] border-[#1B4332]'
                    : 'bg-[#E0A526] text-[#0e1410] border-[#E0A526] hover:bg-[#f0b83a]'
                }`}
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {pdfSaved ? 'check_circle' : 'picture_as_pdf'}
                </span>
                <span>
                  {pdfSaved
                    ? 'PDF Summary Downloaded'
                    : 'Download Diagnosis & Irrigation PDF'}
                </span>
              </button>
            </section>

            {/* Residue Fate Tag + One-Tap Routing Card */}
            <section aria-label="Residue fate routing">
              <div
                role="alert"
                className={`rounded-lg border-2 p-6 flex flex-col gap-5 backdrop-blur-md shadow-lg ${
                  isContaminated
                    ? 'bg-[#fff2e6]/95 border-[#D97706] text-[#4D2600]'
                    : 'bg-[#e8f6ea]/95 border-[#1B4332] text-[#092012]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="material-symbols-outlined text-[26px] shrink-0"
                    aria-hidden="true"
                  >
                    {isContaminated ? 'warning' : 'verified'}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-headline-md">
                      Residue Fate Tag: {isContaminated ? 'Contaminated' : 'Verified Clean'}
                    </h2>
                    <p className="font-body text-body-md">{diagnosis.residueReason}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRouteClick}
                  className="w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-5 py-3 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-tertiary transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    local_shipping
                  </span>
                  <span>
                    {isContaminated
                      ? 'Route to Biogas / Compost Buyer (3.2 km)'
                      : 'Sell Clean Residue in Quick Market'}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>

        {/* Localized 5-Day Humidity & Fungal Spore Forecast */}
        <WeatherForecastWidget
          language={language}
          variant="paper"
          diagnosis={diagnosis}
          onAdvisorySnapshot={handleAdvisorySnapshot}
        />

        {/* Recent Scans Strip */}
        {scanHistory.length > 0 && (
          <section className="flex flex-col gap-4 pt-6 border-t border-white/15">
            <h2
              className="text-xl font-semibold text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              Recent Field Scans
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {scanHistory.slice(0, 4).map((item) => {
                const active = item.id === diagnosis.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onDiagnosisUpdate(item, false)}
                    className={`text-left rounded-md border p-3 flex items-center gap-3 transition-colors cursor-pointer backdrop-blur-md ${
                      active
                        ? 'bg-[#faf7f0] border-[#E0A526] ring-1 ring-[#E0A526]'
                        : 'bg-[#faf7f0]/90 border-white/20 hover:border-[#E0A526]'
                    }`}
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.pestName}
                      fallbackIcon="psychiatry"
                      className="w-14 h-14 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block font-title text-sm font-semibold text-light-on-surface truncate">
                        {item.pestName}
                      </span>
                      <span className="block font-body text-xs text-light-on-surface-variant truncate">
                        {item.cropName} · {item.timestamp}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
