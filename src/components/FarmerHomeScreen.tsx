import {
  AppScreen,
  DiagnosisResult,
  Language,
  STITCH_IMAGES,
  UI_COPY,
} from '../data/cropData';
import { UtilityTopRow } from './MobileHeader';
import { MobileBottomNav } from './MobileBottomNav';
import { SafeImage } from './SafeImage';

interface FarmerHomeScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  diagnosis: DiagnosisResult;
  onNavigate: (screen: AppScreen) => void;
  onOpenOfficerBroadcastAlert?: string | null;
}

export function FarmerHomeScreen({
  language,
  onLanguageChange,
  diagnosis,
  onNavigate,
  onOpenOfficerBroadcastAlert,
}: FarmerHomeScreenProps) {
  const t = UI_COPY[language];
  const isContaminated = diagnosis.residueStatus === 'contaminated';

  return (
    <div className="relative min-h-full w-full bg-light-surface flex flex-col justify-between overflow-hidden">
      {/* Subtle Natural Linen & Sunlit Botanical Texture Backdrop */}
      <SafeImage
        src={STITCH_IMAGES.textureBg}
        alt=""
        ariaHidden
        fallbackClassName="bg-gradient-to-b from-light-primary-container/20 via-light-surface to-light-surface-container-low"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />

      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
        <UtilityTopRow language={language} onLanguageChange={onLanguageChange} />

        {/* Weather & Soil Humidity Summary */}
        <div className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant">
          <div className="flex items-center gap-gutter-xs text-light-on-surface min-w-0">
            <span
              className="material-symbols-outlined text-[18px] text-light-secondary shrink-0"
              aria-hidden="true"
            >
              wb_sunny
            </span>
            <span className="font-label text-label-md tabular-nums truncate">
              {t.weatherClear}
            </span>
          </div>
          <span className="text-light-outline-variant shrink-0" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-gutter-xs text-light-on-surface min-w-0">
            <span
              className="material-symbols-outlined text-[18px] text-light-primary shrink-0"
              aria-hidden="true"
            >
              water_drop
            </span>
            <span className="font-label text-label-md tabular-nums truncate">
              {t.soilHumidity}
            </span>
          </div>
          <span className="text-light-outline-variant shrink-0" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-gutter-xs text-light-on-surface-variant shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              air
            </span>
            <span className="font-label text-label-md tabular-nums">
              {t.windSpeed}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Live Officer Advisory Banner if one was broadcast */}
        {onOpenOfficerBroadcastAlert && (
          <div
            role="status"
            className="rounded-md bg-light-warning-container border border-light-secondary px-gutter-md py-gutter-sm flex items-start gap-gutter-sm text-light-on-warning-container"
          >
            <span
              className="material-symbols-outlined text-[18px] shrink-0 mt-0.5"
              aria-hidden="true"
            >
              campaign
            </span>
            <div className="min-w-0">
              <span className="block font-label text-label-sm">
                District Officer Alert
              </span>
              <span className="block font-body text-body-md leading-snug">
                {onOpenOfficerBroadcastAlert}
              </span>
            </div>
          </div>
        )}

        {/* Natural Editorial Field Preface */}
        <section
          aria-label="Field preface"
          className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden"
        >
          {/* Editorial Field Photo with Signature Amber Frame Accent */}
          <div className="relative h-36 border-b-4 border-light-secondary">
            <SafeImage
              src={STITCH_IMAGES.maizeFieldPreface}
              alt="Morning sunlight over green maize fields in Kathua Valley"
              fallbackIcon="agriculture"
              fallbackLabel="Kathua Valley Maize Field"
              className="w-full h-full object-cover block"
            />
            <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-full bg-light-surface-container-lowest/95 border border-light-outline-variant">
              <span
                className="w-2 h-3 bg-light-secondary inline-block rounded-sm"
                aria-hidden="true"
              />
              <span className="font-label text-label-sm text-light-on-surface">
                {t.prefaceKicker}
              </span>
            </div>
          </div>

          {/* Editorial Intro + Central Camera CTA */}
          <div className="p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-lg-mobile text-light-on-surface">
                {t.greeting}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-1">
                {t.greetingSub}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('ai-diagnosis')}
              className="w-full text-left rounded-md bg-light-primary text-light-on-primary p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-light-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change cursor-pointer"
            >
              <div className="flex items-center gap-gutter-md min-w-0">
                {/* Custom SVG: Smartphone scanning a plant leaf */}
                <div className="w-14 h-14 rounded-md bg-light-tertiary flex items-center justify-center border border-light-primary-container shrink-0">
                  <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                    <rect
                      x="13"
                      y="4"
                      width="22"
                      height="40"
                      rx="4"
                      stroke="#D8F3DC"
                      strokeWidth="2.5"
                    />
                    <line
                      x1="20"
                      y1="8"
                      x2="28"
                      y2="8"
                      stroke="#D8F3DC"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M24 31C29.5 31 32 26.5 32 21C26.5 21 22 23.5 22 29C22 29.7 22.1 30.4 22.3 31H24Z"
                      fill="#D8F3DC"
                    />
                    <path
                      d="M24 31V24"
                      stroke="#1B4332"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M16 18H20M28 18H32M16 34H20M28 34H32"
                      stroke="#D97706"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-title text-title-lg text-light-on-primary truncate">
                    {t.scanTitle}
                  </span>
                  <span className="font-body text-body-md text-light-primary-container truncate">
                    {t.scanDesc}
                  </span>
                </div>
              </div>
              <span className="w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  photo_camera
                </span>
              </span>
            </button>
          </div>
        </section>

        {/* Quick-Access Status Cards */}
        <section aria-label="Field and residue status" className="flex flex-col gap-gutter-md">
          {/* Card 1: My Field Health */}
          <button
            type="button"
            onClick={() => onNavigate('ai-diagnosis')}
            className="w-full text-left rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm hover:border-light-primary transition-colors duration-state-change cursor-pointer"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-[22px] text-light-primary"
                  aria-hidden="true"
                >
                  psychiatry
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  {t.healthTitle}
                </h2>
              </div>
              <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
                {diagnosis.timestamp}
              </span>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-body text-body-md text-light-on-surface truncate">
                  {diagnosis.cropName} • Plot 4B
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant truncate">
                  {isContaminated
                    ? 'Treatment & containment active'
                    : 'Leaf looks healthy & clean'}
                </span>
              </div>
              <span
                role="status"
                className={`shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label ${
                  isContaminated
                    ? 'bg-light-error-container text-light-on-error-container'
                    : 'bg-light-success-container text-light-on-success-container'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {isContaminated ? 'pest_control' : 'verified'}
                </span>
                <span className="font-label text-label-md whitespace-nowrap">
                  {diagnosis.pestName}
                </span>
              </span>
            </div>
          </button>

          {/* Card 2: Post-Harvest Residue Tag */}
          <button
            type="button"
            onClick={() => onNavigate('residue-market')}
            className="w-full text-left rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md hover:border-light-primary transition-colors duration-state-change cursor-pointer"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-[22px] text-light-primary"
                  aria-hidden="true"
                >
                  recycling
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  {t.residueTitle}
                </h2>
              </div>
              <span
                className="material-symbols-outlined text-[20px] text-light-on-surface-variant"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-md text-light-on-surface">
                  Plot 2A (Wheat Straw)
                </span>
                <span
                  role="status"
                  className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-success-container text-light-on-success-container font-label"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    verified
                  </span>
                  <span className="font-label text-label-md whitespace-nowrap">
                    Verified Clean
                  </span>
                </span>
              </div>

              <div className="flex flex-col items-start gap-gutter-xs pt-gutter-sm border-t border-light-surface-container">
                <span className="font-body text-body-md text-light-on-surface">
                  Plot 4B ({diagnosis.cropName} Stover)
                </span>
                <span
                  role="status"
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label ${
                    isContaminated
                      ? 'bg-light-warning-container text-light-on-warning-container'
                      : 'bg-light-success-container text-light-on-success-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {isContaminated ? 'warning' : 'verified'}
                  </span>
                  <span className="font-label text-label-md">
                    {isContaminated
                      ? diagnosis.routed
                        ? 'Routed • Biogas Pickup Active'
                        : 'Contaminated – Compost Only'
                      : 'Verified Clean – Fodder Safe'}
                  </span>
                </span>
              </div>
            </div>
          </button>
        </section>
      </main>

      {/* Bottom Navigation Bar */}
      <MobileBottomNav
        activeScreen="farmer-home"
        language={language}
        onNavigate={onNavigate}
      />
    </div>
  );
}
