import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DiagnosisResult,
  EDITORIAL_HERO_IMAGES,
  Language,
  LANGUAGE_OPTIONS,
  RESIDUE_BUYERS,
  ScheduledOrder,
  STITCH_IMAGES,
  UI_COPY,
  VillageNode,
} from '../data/cropData';
import { useAdvisorySpeech } from '../hooks/useAdvisorySpeech';
import {
  AdvisoryAudioLang,
  buildHomePestAdvisories,
  buildSpokenAdvisoryScript,
} from '../utils/advisorySpeech';
import { PestAdvisoryAudioPanel } from './PestAdvisoryAudioPanel';
import { SafeImage } from './SafeImage';
import { WebPage } from './WebLayout';
import {
  AdvisoryForecastSnapshot,
  WeatherForecastWidget,
} from './WeatherForecastWidget';
import { downloadFieldReportPdf } from '../utils/pdfReport';

interface WebHomePageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  diagnosis: DiagnosisResult;
  villages: VillageNode[];
  orders: ScheduledOrder[];
  broadcastAlertText: string | null;
  onNavigate: (page: WebPage) => void;
}

export function WebHomePage({
  language,
  onLanguageChange,
  diagnosis,
  villages,
  orders,
  broadcastAlertText,
  onNavigate,
}: WebHomePageProps) {
  const t = UI_COPY[language];
  const isContaminated = diagnosis.residueStatus === 'contaminated';

  /* Allows users to flip between the golden-hour wheat field and dew-covered leaf close-up */
  const [backdropMode, setBackdropMode] = useState<'field' | 'leaf'>('field');
  const [liveWeather, setLiveWeather] = useState<{
    tempMaxC: number;
    humidityPct: number;
    windKmh: number;
  } | null>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);

  const handleTodayMetrics = useCallback(
    (metrics: { tempMaxC: number; humidityPct: number; windKmh: number }) => {
      setLiveWeather(metrics);
    },
    [],
  );

  const [advisorySnapshot, setAdvisorySnapshot] =
    useState<AdvisoryForecastSnapshot | null>(null);
  const [pdfSaved, setPdfSaved] = useState(false);

  const handleAdvisorySnapshot = useCallback((next: AdvisoryForecastSnapshot) => {
    setAdvisorySnapshot(next);
  }, []);

  const handleDownloadSummaryPdf = useCallback(() => {
    downloadFieldReportPdf({
      diagnosis,
      locationLabel: advisorySnapshot?.locationLabel ?? 'Kathua, J&K',
      forecastDays: advisorySnapshot?.forecastDays ?? [],
      forecastSource: advisorySnapshot?.forecastSource ?? 'unavailable',
      forecastFetchedAt: advisorySnapshot?.forecastFetchedAt ?? null,
      crop: advisorySnapshot?.crop ?? 'wheat',
      soil: advisorySnapshot?.soil ?? 'loam',
      autoAdjust: advisorySnapshot?.autoAdjust ?? true,
      broadcastAlertText,
    });
    setPdfSaved(true);
    window.setTimeout(() => setPdfSaved(false), 3000);
  }, [diagnosis, advisorySnapshot, broadcastAlertText]);

  const speech = useAdvisorySpeech();
  const pestAdvisories = useMemo(
    () => buildHomePestAdvisories(diagnosis, villages, broadcastAlertText),
    [diagnosis, villages, broadcastAlertText],
  );
  const scanAdvisory = useMemo(
    () => pestAdvisories.find((a) => a.id === `scan-${diagnosis.id}`) ?? null,
    [pestAdvisories, diagnosis.id],
  );

  const handleQuickPlayScan = useCallback(
    (lang: AdvisoryAudioLang) => {
      if (!scanAdvisory) return;
      const isSamePlaying =
        speech.activeId === scanAdvisory.id &&
        speech.activeLang === lang &&
        speech.status === 'playing';
      const isSamePaused =
        speech.activeId === scanAdvisory.id &&
        speech.activeLang === lang &&
        speech.status === 'paused';
      if (isSamePlaying) {
        speech.pause();
        return;
      }
      if (isSamePaused) {
        speech.resume();
        return;
      }
      speech.speak({
        id: scanAdvisory.id,
        text: buildSpokenAdvisoryScript(scanAdvisory, lang),
        lang,
        rate: 0.94,
      });
    },
    [scanAdvisory, speech],
  );

  /* Calm parallax drift on the hero image; skips completely when prefers-reduced-motion is on */
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!heroBgRef.current) return;
        const offset = Math.min(window.scrollY * 0.22, 120);
        heroBgRef.current.style.transform = `translate3d(0, ${offset}px, 0) scale(1.06)`;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  /* Gentle IntersectionObserver fade-up reveal for below-the-fold sections */
  useEffect(() => {
    const nodes = document.querySelectorAll('.editorial-reveal');
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const totalOutbreaks = Math.max(
    18,
    villages.reduce((sum, v) => sum + v.cases, 0),
  );
  const extraTons = orders
    .filter((o) => o.mode === 'sell')
    .reduce((sum, o) => sum + Math.round((parseInt(o.quantityLabel, 10) || 0) / 10), 0);
  const cleanResidueTons = 428 + Math.max(0, extraTons - 5);
  const burningPreventedTons = 1240 + Math.max(0, extraTons - 5);

  const heroImageSrc =
    backdropMode === 'field'
      ? EDITORIAL_HERO_IMAGES.wheatField
      : EDITORIAL_HERO_IMAGES.leafCloseup;

  const isIndic = language !== 'en';

  return (
    <div
      className="relative w-full bg-[#0e1410] text-[#f4f0e6]"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      {/* Fixed full-page film-grain overlay (pure SVG feTurbulence, 8% opacity, overlay blend) */}
      <div
        aria-hidden="true"
        className="editorial-grain fixed inset-0 z-30 pointer-events-none"
      />

      {/* Live District Officer Advisory Strip (appears directly below top nav when broadcast) */}
      {broadcastAlertText && (
        <div
          role="status"
          className="relative z-30 pt-24 md:pt-16 bg-[#241b08] border-b border-[#E0A526]/40 text-[#f4f0e6]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <span
                className="material-symbols-outlined text-[18px] text-[#E0A526]"
                aria-hidden="true"
              >
                campaign
              </span>
              <span>District Officer Alert: {broadcastAlertText}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="text-sm font-semibold text-[#E0A526] underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              View Outbreak Map
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
       * 1. FULL-BLEED CINEMATIC EDITORIAL HERO (100svh)
       * Moody golden-hour wheat field (or leaf close-up alternate) with
       * linear-gradient scrim, corner vignette, harvest amber hairline rule,
       * bold Fraunces serif headline + Noto Sans Devanagari/Gurmukhi fallback.
       * ================================================================= */}
      <section
        aria-label="CropCycle AI field introduction"
        className="relative w-full min-h-[100svh] flex flex-col justify-end overflow-hidden bg-[#0a0c08]"
      >
        {/* Parallax Photographic Backdrop */}
        <div
          ref={heroBgRef}
          className="absolute inset-0 w-full h-full will-change-transform scale-[1.06]"
        >
          <SafeImage
            src={heroImageSrc}
            alt={
              backdropMode === 'field'
                ? 'Golden-hour wheat field across the plains of Jammu and Kashmir with distant foothills'
                : 'Close-up of a dew-covered crop leaf illuminated by warm amber dusk light'
            }
            fallbackIcon="agriculture"
            fallbackLabel="Northern India Wheat Field at Dusk"
            fallbackClassName="bg-gradient-to-b from-[#1a2216] via-[#121810] to-[#0a0c08] text-[#f4f0e6]"
            className="w-full h-full object-cover object-center block transition-opacity duration-700"
          />
        </div>

        {/* Dark Directional Gradient Overlay (ensures WCAG AA+ contrast under text) */}
        <div
          aria-hidden="true"
          className="editorial-hero-scrim absolute inset-0 pointer-events-none"
        />

        {/* Soft Radial Vignette Darkening Corners */}
        <div
          aria-hidden="true"
          className="editorial-vignette absolute inset-0 pointer-events-none"
        />

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 lg:px-10 pt-36 pb-12 sm:pb-16 lg:pb-20 flex flex-col gap-8">
          <div className="max-w-3xl flex flex-col gap-5">
            {/* Subtle unboxed location line + thin harvest amber rule (no box/badge logo) */}
            <div className="flex items-center gap-3 text-xs sm:text-sm tracking-wide text-[#e2dfd3]/90">
              <span
                aria-hidden="true"
                className="inline-block w-10 h-px bg-[#E0A526] shrink-0"
              />
              <span>Jammu &amp; Kashmir · Punjab · Haryana</span>
            </div>

            {/* Bold Editorial Serif Headline with safe line-height for Indic scripts */}
            <h1
              style={{
                fontFamily: 'var(--font-editorial-serif)',
                textWrap: 'balance',
              }}
              className={`font-bold text-[#f4f0e6] tracking-[-0.02em] ${
                isIndic
                  ? 'text-[clamp(2rem,5.2vw,3.85rem)] leading-[1.3]'
                  : 'text-[clamp(2.3rem,5.6vw,4.5rem)] leading-[1.06]'
              }`}
            >
              {t.heroHeadline}
            </h1>

            {/* Concise Documentary Sub-line */}
            <p className="text-base sm:text-xl text-[#e4e1d5] max-w-2xl leading-relaxed font-normal">
              {t.heroSubline}
            </p>

            {/* Primary & Secondary Actions — >= 48px tap targets, icon + text for low-literacy accessibility */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pt-3">
              <button
                type="button"
                onClick={() => onNavigate('scanner')}
                className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3 rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-base hover:bg-[#f0b83a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0A526] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  photo_camera
                </span>
                <span>{t.heroPrimaryCta}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3 rounded-md border border-[#f4f0e6]/45 bg-[#0a0c08]/40 text-[#f4f0e6] font-semibold text-base hover:border-[#E0A526] hover:text-[#E0A526] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0A526] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  storefront
                </span>
                <span>{t.heroSecondaryCta}</span>
              </button>
            </div>
          </div>

          {/* Bottom Hero Meta Row: Alternate Scene Toggle & Quiet Scroll Cue */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-white/15">
            <div
              role="group"
              aria-label="Hero backdrop photograph"
              className="inline-flex items-center gap-1 p-1 rounded-md border border-white/20 bg-black/35"
            >
              <button
                type="button"
                aria-pressed={backdropMode === 'field'}
                onClick={() => setBackdropMode('field')}
                className={`min-h-[36px] px-3 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  backdropMode === 'field'
                    ? 'bg-[#f4f0e6] text-[#0e1410]'
                    : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                }`}
              >
                Wheat Field
              </button>
              <button
                type="button"
                aria-pressed={backdropMode === 'leaf'}
                onClick={() => setBackdropMode('leaf')}
                className={`min-h-[36px] px-3 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  backdropMode === 'leaf'
                    ? 'bg-[#f4f0e6] text-[#0e1410]'
                    : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                }`}
              >
                Leaf Close-Up
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs sm:text-sm text-[#e2dfd3]/85 font-mono tabular-nums">
              <span>{liveWeather ? `${liveWeather.tempMaxC}°C` : t.weatherClear}</span>
              <span aria-hidden="true" className="opacity-40">
                |
              </span>
              <span>
                {liveWeather ? `${liveWeather.humidityPct}% Humidity` : t.soilHumidity}
              </span>
              <span aria-hidden="true" className="opacity-40 hidden sm:inline">
                |
              </span>
              <span className="hidden sm:inline">
                {liveWeather ? `${liveWeather.windKmh} km/h` : t.windSpeed}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
       * 2. DEEP CHARCOAL-GREEN SECTION (#0e1410)
       * Three concise stat/feature cards: Offline diagnosis, Village alerts,
       * Residue marketplace — separated by hairline rules and amber numerals.
       * ================================================================= */}
      <section
        aria-label="Core capabilities"
        className="relative z-10 w-full bg-[#0e1410] border-t border-white/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 lg:py-24 flex flex-col gap-12">
          <div className="editorial-reveal max-w-2xl flex flex-col gap-3">
            <span className="inline-block w-12 h-px bg-[#E0A526]" aria-hidden="true" />
            <h2
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#f4f0e6] leading-tight"
            >
              Built for the field, ready for every harvest
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Card 1: Offline diagnosis */}
            <button
              type="button"
              onClick={() => onNavigate('scanner')}
              className="editorial-reveal group text-left p-7 lg:p-8 rounded-lg border border-white/12 bg-[#141c16] hover:border-[#E0A526]/70 transition-colors flex flex-col justify-between gap-6 cursor-pointer min-h-[220px]"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span
                    className="material-symbols-outlined text-[26px] text-[#E0A526]"
                    aria-hidden="true"
                  >
                    offline_pin
                  </span>
                  <span className="font-mono text-xs text-[#cbd5cc] tabular-nums">
                    {diagnosis.confidence}% match
                  </span>
                </div>
                <h3
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                  className="text-2xl font-semibold text-[#f4f0e6]"
                >
                  {t.statOfflineTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#cbd5cc] leading-relaxed">
                  {t.statOfflineDesc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E0A526] group-hover:underline underline-offset-4">
                <span>Open scanner</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </button>

            {/* Card 2: Village alerts */}
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="editorial-reveal group text-left p-7 lg:p-8 rounded-lg border border-white/12 bg-[#141c16] hover:border-[#E0A526]/70 transition-colors flex flex-col justify-between gap-6 cursor-pointer min-h-[220px]"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span
                    className="material-symbols-outlined text-[26px] text-[#E0A526]"
                    aria-hidden="true"
                  >
                    campaign
                  </span>
                  <span className="font-mono text-xs text-[#cbd5cc] tabular-nums">
                    {totalOutbreaks} active
                  </span>
                </div>
                <h3
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                  className="text-2xl font-semibold text-[#f4f0e6]"
                >
                  {t.statAlertsTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#cbd5cc] leading-relaxed">
                  {t.statAlertsDesc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E0A526] group-hover:underline underline-offset-4">
                <span>View spread map</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </button>

            {/* Card 3: Residue marketplace */}
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="editorial-reveal group text-left p-7 lg:p-8 rounded-lg border border-white/12 bg-[#141c16] hover:border-[#E0A526]/70 transition-colors flex flex-col justify-between gap-6 cursor-pointer min-h-[220px]"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span
                    className="material-symbols-outlined text-[26px] text-[#E0A526]"
                    aria-hidden="true"
                  >
                    recycling
                  </span>
                  <span className="font-mono text-xs text-[#cbd5cc] tabular-nums">
                    {cleanResidueTons} t ready
                  </span>
                </div>
                <h3
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                  className="text-2xl font-semibold text-[#f4f0e6]"
                >
                  {t.statMarketTitle}
                </h3>
                <p className="text-sm sm:text-base text-[#cbd5cc] leading-relaxed">
                  {t.statMarketDesc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E0A526] group-hover:underline underline-offset-4">
                <span>Find buyers</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================
       * 3. WARM OFF-WHITE PAPER SECTION (#f4f0e6)
       * Faint paper-fiber texture hosting the live Plot Ledger, latest
       * AI diagnosis preview, buyer rate snapshot, and district GIS preview.
       * ================================================================= */}
      <section
        aria-label="Field records and live dispatch"
        className="editorial-paper-texture relative z-10 w-full text-[#111813] border-t border-[#111813]/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 lg:py-24 flex flex-col gap-12">
          <div className="editorial-reveal flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#111813]/15">
            <div className="max-w-2xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#475249]">
                <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
                <span>Kathua Field Dispatch · Live Sync</span>
              </div>
              <h2
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="text-3xl sm:text-4xl font-semibold text-[#111813] leading-tight"
              >
                From morning leaf check to verified pickup
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onLanguageChange(opt.id)}
                  className={`min-h-[40px] px-3 rounded border text-xs font-semibold cursor-pointer transition-colors ${
                    language === opt.id
                      ? 'bg-[#111813] text-[#f4f0e6] border-[#111813]'
                      : 'border-[#111813]/25 text-[#111813]/80 hover:border-[#111813]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* English & Hindi Text-to-Speech Pest Advisories */}
          <div className="editorial-reveal">
            <PestAdvisoryAudioPanel
              advisories={pestAdvisories}
              pageLanguage={language}
              speech={speech}
              onOpenScanner={() => onNavigate('scanner')}
            />
          </div>

          {/* Localized 5-Day Weather & Fungal Spore Risk Forecast */}
          <div className="editorial-reveal">
            <WeatherForecastWidget
              language={language}
              variant="paper"
              diagnosis={diagnosis}
              broadcastAlertText={broadcastAlertText}
              onScanClick={() => onNavigate('scanner')}
              onTodayMetrics={handleTodayMetrics}
              onAdvisorySnapshot={handleAdvisorySnapshot}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Latest Leaf Scan Preview */}
            <article className="editorial-reveal lg:col-span-7 rounded-lg overflow-hidden border border-[#111813]/15 bg-[#faf7f0] grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 relative min-h-[240px]">
                <SafeImage
                  src={diagnosis.imageUrl}
                  alt={`Captured ${diagnosis.cropName} leaf showing ${diagnosis.pestName}`}
                  fallbackIcon="psychiatry"
                  fallbackLabel="Leaf Specimen"
                  className="w-full h-full object-cover block"
                />
                {diagnosis.confidence >= 60 && (
                  <div
                    style={{ top: '24%', left: '16%', width: '68%', height: '56%' }}
                    className={`absolute border-2 rounded-sm pointer-events-none ${
                      isContaminated ? 'border-[#BA1A1A]' : 'border-[#1B4332]'
                    }`}
                  >
                    <span
                      className={`inline-block px-2 py-0.5 font-mono text-[11px] font-semibold text-white ${
                        isContaminated ? 'bg-[#BA1A1A]' : 'bg-[#1B4332]'
                      }`}
                    >
                      {diagnosis.pestName} {diagnosis.confidence}%
                    </span>
                    <span className="block mt-1 px-1.5 py-0.5 w-fit rounded-sm bg-black/75 text-[#f4f0e6] text-[10px] font-medium">
                      {t.approxBoxLabel}
                    </span>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-semibold text-[#475249]">
                    01. Latest Field Scan · {diagnosis.timestamp}
                  </span>
                  <h3
                    style={{ fontFamily: 'var(--font-editorial-serif)' }}
                    className="text-2xl font-semibold text-[#111813]"
                  >
                    {diagnosis.cropName} · {diagnosis.pestName}
                  </h3>
                  <p className="text-sm text-[#343f36] leading-relaxed">
                    {diagnosis.residueReason}
                  </p>
                  <p className="text-[11px] text-[#5c3d00] bg-[#fff8e6] border border-[#D97706]/35 rounded px-2.5 py-1.5 leading-snug">
                    {t.aiDisclaimer}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#111813]/10 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isContaminated ? 'text-[#9a3412]' : 'text-[#1B4332]'
                      }`}
                    >
                      {isContaminated
                        ? diagnosis.routed
                          ? 'Routed to Kathua BioPower'
                          : 'Contaminated – Compost Only'
                        : 'Verified Clean Residue'}
                    </span>

                    {scanAdvisory && (
                      <div className="flex items-center gap-1.5" role="group" aria-label="Quick listen to latest scan">
                        {(['en', 'hi'] as const).map((lang) => {
                          const isPlayingThis =
                            speech.activeId === scanAdvisory.id &&
                            speech.activeLang === lang &&
                            speech.status === 'playing';
                          return (
                            <button
                              key={lang}
                              type="button"
                              disabled={!speech.supported}
                              onClick={() => handleQuickPlayScan(lang)}
                              aria-label={
                                isPlayingThis
                                  ? `Pause ${lang === 'hi' ? 'Hindi' : 'English'} scan advisory`
                                  : `Listen to latest scan in ${lang === 'hi' ? 'Hindi' : 'English'}`
                              }
                              className={`inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                isPlayingThis
                                  ? 'bg-[#E0A526] text-[#0e1410] border-[#E0A526]'
                                  : 'border-[#111813]/25 bg-transparent text-[#111813] hover:border-[#111813]'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                {isPlayingThis ? 'pause' : 'volume_up'}
                              </span>
                              <span>{lang === 'hi' ? 'सुनें हिंदी' : 'EN Audio'}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('scanner')}
                      className="flex-1 min-w-[148px] inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-md bg-[#111813] text-[#f4f0e6] text-[13px] font-semibold hover:bg-[#1B4332] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Open diagnosis</span>
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSummaryPdf}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-md border text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        pdfSaved
                          ? 'bg-[#1B4332] text-[#f4f0e6] border-[#1B4332]'
                          : 'bg-[#E0A526] text-[#0e1410] border-[#E0A526] hover:bg-[#f0b83a]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        {pdfSaved ? 'check_circle' : 'picture_as_pdf'}
                      </span>
                      <span>{pdfSaved ? 'PDF saved' : 'PDF Report'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>

            {/* Buyer Rate Snapshot on Warm Paper */}
            <article className="editorial-reveal lg:col-span-5 rounded-lg border border-[#111813]/15 bg-[#faf7f0] p-6 lg:p-8 flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <span className="text-xs font-semibold text-[#475249]">
                  02. Local Buyer Rates · Pickup in 45 min
                </span>
                <div className="divide-y divide-[#111813]/10">
                  {RESIDUE_BUYERS.slice(0, 3).map((buyer) => (
                    <div
                      key={buyer.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-[#111813] truncate">
                          {buyer.shortName}
                        </span>
                        <span className="block text-xs text-[#475249]">
                          {buyer.distanceKm} km · {buyer.tagLabel}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#111813] tabular-nums shrink-0">
                        ₹{buyer.ratePerQtl}/qtl
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('market')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold hover:bg-[#f0b83a] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  storefront
                </span>
                <span>{t.heroSecondaryCta}</span>
              </button>
            </article>

            {/* District GIS Map Preview */}
            <article className="editorial-reveal lg:col-span-12 rounded-lg overflow-hidden border border-[#111813]/15 bg-[#faf7f0] grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-semibold text-[#475249]">
                    03. District Outbreak Intelligence · Wind NE 14 km/h
                  </span>
                  <h3
                    style={{ fontFamily: 'var(--font-editorial-serif)' }}
                    className="text-2xl font-semibold text-[#111813]"
                  >
                    Live spread tracking across Kathua blocks
                  </h3>
                  <p className="text-sm text-[#343f36] leading-relaxed">
                    Inspect Fall Armyworm and Parthenium hotspots in Nagri Parole and Barnoti, or open Officer HQ to broadcast Voice and SMS advisories directly to farmer homes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('map')}
                    className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-md bg-[#111813] text-[#f4f0e6] text-sm font-semibold hover:bg-[#1B4332] transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      map
                    </span>
                    <span>Explore Spread Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('officer')}
                    className="inline-flex items-center gap-1.5 min-h-[48px] px-3 text-sm font-semibold text-[#111813] underline underline-offset-4 hover:text-[#9a6b06] cursor-pointer"
                  >
                    <span>Open Officer HQ</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 relative min-h-[260px] bg-[#e5e0d4]">
                <SafeImage
                  src={STITCH_IMAGES.kathuaBasemap}
                  alt="Aerial satellite GIS map of Kathua agricultural fields"
                  fallbackIcon="map"
                  fallbackLabel="Kathua District GIS Map"
                  className="w-full h-full object-cover block"
                />
                <svg
                  viewBox="0 0 800 580"
                  preserveAspectRatio="xMidYMid slice"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <polygon
                    points="150,150 280,130 310,230 190,260"
                    fill="#BA1A1A"
                    fillOpacity="0.28"
                    stroke="#BA1A1A"
                    strokeWidth="3"
                  />
                  <polygon
                    points="360,240 510,220 530,340 390,360"
                    fill="#E0A526"
                    fillOpacity="0.3"
                    stroke="#E0A526"
                    strokeWidth="3"
                  />
                  <polygon
                    points="210,360 340,340 360,460 220,470"
                    fill="#1B4332"
                    fillOpacity="0.26"
                    stroke="#D8F3DC"
                    strokeWidth="3"
                  />
                  <line
                    x1="230"
                    y1="195"
                    x2="445"
                    y2="290"
                    stroke="#E0A526"
                    strokeWidth="4"
                    strokeDasharray="8 6"
                  />
                  <circle cx="230" cy="195" r="14" fill="#BA1A1A" stroke="#FFFFFF" strokeWidth="4" />
                  <circle cx="445" cy="290" r="14" fill="#E0A526" stroke="#FFFFFF" strokeWidth="4" />
                  <circle cx="285" cy="410" r="13" fill="#1B4332" stroke="#FFFFFF" strokeWidth="4" />
                </svg>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* =================================================================
       * 4. DEEP CHARCOAL-GREEN IMPACT STRIP (#0e1410)
       * ================================================================= */}
      <section
        aria-label="District impact metrics"
        className="relative z-10 w-full bg-[#0e1410] border-t border-white/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex flex-col gap-1 border-t border-[#E0A526]/60 pt-4">
            <span className="text-xs text-[#cbd5cc]">Active outbreaks</span>
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#f4f0e6] tabular-nums"
            >
              {totalOutbreaks}
            </span>
          </div>
          <div className="flex flex-col gap-1 border-t border-[#E0A526]/60 pt-4">
            <span className="text-xs text-[#cbd5cc]">Clean residue available</span>
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#f4f0e6] tabular-nums"
            >
              {cleanResidueTons} t
            </span>
          </div>
          <div className="flex flex-col gap-1 border-t border-[#E0A526]/60 pt-4">
            <span className="text-xs text-[#cbd5cc]">Stubble burning prevented</span>
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#f4f0e6] tabular-nums"
            >
              {burningPreventedTons.toLocaleString('en-IN')} t
            </span>
          </div>
          <div className="flex flex-col gap-1 border-t border-[#E0A526]/60 pt-4">
            <span className="text-xs text-[#cbd5cc]">Synced pickups</span>
            <span
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#f4f0e6] tabular-nums"
            >
              {orders.length}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
