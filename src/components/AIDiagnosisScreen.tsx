import { useEffect, useRef, useState } from 'react';
import {
  AppScreen,
  DiagnosisResult,
  INITIAL_DIAGNOSIS,
  Language,
  UI_COPY,
} from '../data/cropData';
import { SafeImage } from './SafeImage';
import { MobileBottomNav } from './MobileBottomNav';
import { getMockDiagnosis, simulateDelay } from '../data/mockServices';

interface AIDiagnosisScreenProps {
  language: Language;
  diagnosis: DiagnosisResult;
  onDiagnosisUpdate: (result: DiagnosisResult, isNewScan?: boolean) => void;
  onRouteToBuyer: (buyerId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function AIDiagnosisScreen({
  language,
  diagnosis,
  onDiagnosisUpdate,
  onRouteToBuyer,
  onNavigate,
}: AIDiagnosisScreenProps) {
  const t = UI_COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const isContaminated = diagnosis.residueStatus === 'contaminated';

  // Stop speech when leaving or switching diagnosis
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
      .join(' ')} ${diagnosis.residueReason}`;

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

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setScanError(null);
    setIsAnalyzing(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.readAsDataURL(file);
      });

      await simulateDelay(550);
      const newResult = getMockDiagnosis({
        imageUrl: dataUrl,
        language,
        plotLabel: 'Kathua • Plot 4B Field Scan',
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
  };

  const isSample = diagnosis.id === INITIAL_DIAGNOSIS.id;

  return (
    <div className="min-h-full w-full bg-light-surface flex flex-col justify-between">
      {/* Contextual Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin py-gutter-md flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <button
            type="button"
            aria-label="Go back to Home"
            onClick={() => onNavigate('farmer-home')}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-title text-title-lg text-light-on-surface truncate">
              {t.diagnosisTitle}
            </h1>
            <p className="font-label text-label-md text-light-on-surface-variant truncate">
              {diagnosis.plotLabel}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-md shrink-0">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            offline_pin
          </span>
          <span>{t.offlineAi}</span>
        </span>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Top Half: Captured Photo with AI Bounding-Box Overlay */}
        <section aria-label="Captured leaf analysis" className="flex flex-col gap-gutter-sm">
          <div className="relative rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
            <SafeImage
              src={diagnosis.imageUrl}
              alt={`Captured ${diagnosis.cropName} leaf showing ${diagnosis.pestName}`}
              fallbackIcon="psychiatry"
              fallbackLabel={`${diagnosis.cropName} Leaf Specimen`}
              className="w-full h-60 object-cover block"
            />

            {/* Alert Tag (Top-Left) */}
            <div className="absolute top-3 left-3">
              <span
                role="status"
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label shadow-sm ${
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

            {/* AI Bounding Box Overlay (hidden when confidence is below 60%) */}
            {diagnosis.confidence >= 60 && (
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
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-br-sm max-w-full flex-wrap ${
                    isContaminated
                      ? 'bg-light-error text-light-on-error'
                      : 'bg-light-primary text-light-on-primary'
                  }`}
                >
                  <span className="font-label text-label-md">{diagnosis.pestName}</span>
                  <span className="font-mono text-mono-md tabular-nums">
                    {diagnosis.confidence}%
                  </span>
                  <span className="text-[10px] font-semibold opacity-95">
                    · {t.approxBoxLabel}
                  </span>
                </div>
              </div>
            )}

            {/* Loading Overlay during real Gemini analysis */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-light-on-surface/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-light-surface">
                <span
                  className="material-symbols-outlined text-[32px] animate-spin"
                  aria-hidden="true"
                >
                  progress_activity
                </span>
                <span className="font-title text-title-md">Analyzing leaf photo...</span>
              </div>
            )}
          </div>

          {/* Real Camera / Upload Photo Action Bar */}
          <div className="flex items-center justify-between gap-gutter-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelected}
              className="hidden"
              aria-label="Upload or capture crop leaf photo"
            />
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                add_a_photo
              </span>
              <span>{isAnalyzing ? 'Scanning...' : 'Scan New Leaf Photo'}</span>
            </button>

            {!isSample && (
              <button
                type="button"
                onClick={() => onDiagnosisUpdate(INITIAL_DIAGNOSIS, false)}
                className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
              >
                Reset to Sample
              </button>
            )}
          </div>

          {scanError && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container text-light-on-error-container border border-light-error px-gutter-md py-gutter-sm font-body text-body-md"
            >
              {scanError}
            </div>
          )}
        </section>

        {/* Middle Section: Regional Treatment Advice + Audio Listen Button */}
        <section
          aria-label="Regional treatment advice"
          className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="min-w-0">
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
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label hover:bg-light-tertiary transition-colors duration-state-change shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {isPlaying ? 'pause_circle' : 'volume_up'}
              </span>
              <span className="text-label-lg whitespace-nowrap">
                {isPlaying ? t.playing : t.listen}
              </span>
            </button>
          </div>

          <ol className="flex flex-col gap-gutter-md">
            {diagnosis.steps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-gutter-md">
                <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-mono-md flex items-center justify-center shrink-0 tabular-nums">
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

          <p
            role="note"
            className="rounded-md bg-light-warning-container/60 border border-light-secondary/40 px-3 py-2 text-xs text-light-on-warning-container leading-relaxed"
          >
            {t.aiDisclaimer}
          </p>
        </section>

        {/* Bottom Highlight Card (The Core Link): Residue Fate Tag + One-Tap Routing */}
        <section aria-label="Residue fate routing">
          <div
            role="alert"
            className={`rounded-lg border-2 p-gutter-lg flex flex-col gap-gutter-md ${
              isContaminated
                ? 'bg-light-warning-container border-light-secondary text-light-on-warning-container'
                : 'bg-light-success-container border-light-primary text-light-on-success-container'
            }`}
          >
            <div className="flex items-start gap-gutter-md">
              <span
                className="material-symbols-outlined text-[26px] shrink-0"
                aria-hidden="true"
              >
                {isContaminated ? 'warning' : 'verified'}
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md">
                  Residue Fate Tag: {isContaminated ? 'Contaminated' : 'Verified Clean'}
                </h2>
                <p className="font-body text-body-md">{diagnosis.residueReason}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRouteClick}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[52px] px-gutter-lg py-gutter-md rounded bg-light-primary text-light-on-primary font-label hover:bg-light-tertiary transition-colors duration-state-change text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                local_shipping
              </span>
              <span className="text-label-lg leading-snug">
                {diagnosis.routed && diagnosis.routedBuyerName
                  ? `Routed to ${diagnosis.routedBuyerName}`
                  : isContaminated
                    ? 'Route to Local Biogas / Controlled Composting Buyer (3.2 km away)'
                    : 'Sell Clean Residue to Paper Mill or Mushroom Co-op'}
              </span>
            </button>

            {diagnosis.routed && (
              <button
                type="button"
                onClick={() => onNavigate('residue-market')}
                className="w-full inline-flex items-center justify-center gap-1 font-label text-label-md underline cursor-pointer"
              >
                <span>Open Quick Market Pickup Slot</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            )}
          </div>
        </section>
      </main>

      <MobileBottomNav
        activeScreen="ai-diagnosis"
        language={language}
        onNavigate={onNavigate}
      />
    </div>
  );
}
