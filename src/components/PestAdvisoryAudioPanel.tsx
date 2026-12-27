import { useEffect, useState } from 'react';
import { Language } from '../data/cropData';
import { AdvisorySpeechController } from '../hooks/useAdvisorySpeech';
import {
  AdvisoryAudioLang,
  AdvisorySeverity,
  PestAdvisoryItem,
  buildSpokenAdvisoryScript,
} from '../utils/advisorySpeech';

interface PestAdvisoryAudioPanelProps {
  advisories: PestAdvisoryItem[];
  pageLanguage: Language;
  speech: AdvisorySpeechController;
  onOpenScanner?: () => void;
}

const SEVERITY_STYLES: Record<
  AdvisorySeverity,
  { badge: string; icon: string; labelEn: string; labelHi: string }
> = {
  high: {
    badge: 'bg-[#BA1A1A]/10 text-[#991B1B] border-[#BA1A1A]/25',
    icon: 'warning',
    labelEn: 'High Risk',
    labelHi: 'उच्च जोखिम',
  },
  moderate: {
    badge: 'bg-[#B45309]/10 text-[#92400E] border-[#B45309]/25',
    icon: 'visibility',
    labelEn: 'Watch',
    labelHi: 'निगरानी',
  },
  low: {
    badge: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/25',
    icon: 'check_circle',
    labelEn: 'Low Risk',
    labelHi: 'कम जोखिम',
  },
};

export function PestAdvisoryAudioPanel({
  advisories,
  pageLanguage,
  speech,
  onOpenScanner,
}: PestAdvisoryAudioPanelProps) {
  const [audioLang, setAudioLang] = useState<'en' | 'hi'>(
    pageLanguage === 'hi' || pageLanguage === 'doi' ? 'hi' : 'en',
  );
  const [speedMode, setSpeedMode] = useState<'slow' | 'normal'>('normal');

  useEffect(() => {
    if (pageLanguage === 'hi' || pageLanguage === 'doi') {
      setAudioLang('hi');
    } else if (pageLanguage === 'en') {
      setAudioLang('en');
    }
  }, [pageLanguage]);

  const rate = speedMode === 'slow' ? 0.85 : 0.98;
  const isHi = audioLang === 'hi';
  const activeAdvisory = advisories.find((a) => a.id === speech.activeId) ?? null;
  const missingSelectedVoice =
    speech.supported && speech.voicesLoaded && !speech.hasVoiceFor(audioLang);

  const handlePlay = (advisory: PestAdvisoryItem, lang: 'en' | 'hi') => {
    const isSamePlaying =
      speech.activeId === advisory.id &&
      speech.activeLang === lang &&
      speech.status === 'playing';
    const isSamePaused =
      speech.activeId === advisory.id &&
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

    setAudioLang(lang);
    const script = buildSpokenAdvisoryScript(advisory, lang);
    speech.speak({ id: advisory.id, text: script, lang, rate });
  };

  const gridColsClass =
    advisories.length === 1
      ? 'grid-cols-1'
      : advisories.length === 2 || advisories.length === 4
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      aria-labelledby="pest-advisory-audio-heading"
      className="scroll-mt-28 rounded-lg border border-[#111813]/15 bg-[#faf7f0] text-[#111813] p-5 sm:p-7 lg:p-8 flex flex-col gap-6"
    >
      {/* Header & Language / Speed Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-[#111813]/12">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#475249]">
            <span className="inline-block w-7 h-px bg-[#E0A526]" aria-hidden="true" />
            <span>
              {isHi
                ? 'कीट परामर्श ऑडियो · हिंदी और अंग्रेजी'
                : 'Voice Pest Advisories · English & Hindi'}
            </span>
          </div>
          <h3
            id="pest-advisory-audio-heading"
            style={{
              fontFamily: isHi
                ? 'var(--font-sans-hi), var(--font-editorial-serif)'
                : 'var(--font-editorial-serif)',
            }}
            className={`text-2xl sm:text-3xl font-semibold text-[#111813] ${
              isHi ? 'leading-snug' : 'leading-tight'
            }`}
          >
            {isHi ? 'खेत की कीट चेतावनी सुनें' : 'Listen to active pest advisories'}
          </h3>
          <p className="text-sm text-[#343f36] leading-relaxed">
            {isHi
              ? 'अपने खेत और आसपास के गांवों के ताज़ा कीट अलर्ट एक बटन दबाकर हिंदी या अंग्रेजी में सुनें।'
              : 'Hear urgent field scan guidance and nearby village alerts read aloud in English or Hindi.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0 w-full lg:w-auto">
          {/* Audio Language Switcher */}
          <div
            role="group"
            aria-label="Audio advisory language"
            className="grid grid-cols-2 sm:inline-flex rounded-md border border-[#111813]/20 bg-[#f4f0e6] p-1 w-full sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={audioLang === 'en'}
              onClick={() => setAudioLang('en')}
              className={`min-h-[44px] px-4 rounded text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                audioLang === 'en'
                  ? 'bg-[#111813] text-[#f4f0e6]'
                  : 'text-[#111813]/80 hover:text-[#111813]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={audioLang === 'hi'}
              onClick={() => setAudioLang('hi')}
              className={`min-h-[44px] px-4 rounded text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                audioLang === 'hi'
                  ? 'bg-[#111813] text-[#f4f0e6]'
                  : 'text-[#111813]/80 hover:text-[#111813]'
              }`}
            >
              हिंदी
            </button>
          </div>

          {/* Speech Speed Toggle */}
          <div
            role="group"
            aria-label="Playback speed"
            className="grid grid-cols-2 sm:inline-flex rounded-md border border-[#111813]/20 bg-[#f4f0e6] p-1 w-full sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={speedMode === 'slow'}
              onClick={() => setSpeedMode('slow')}
              className={`min-h-[44px] px-3 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                speedMode === 'slow'
                  ? 'bg-[#E0A526] text-[#0e1410]'
                  : 'text-[#111813]/80 hover:text-[#111813]'
              }`}
            >
              {isHi ? '0.85x धीमा' : '0.85x Slow'}
            </button>
            <button
              type="button"
              aria-pressed={speedMode === 'normal'}
              onClick={() => setSpeedMode('normal')}
              className={`min-h-[44px] px-3 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                speedMode === 'normal'
                  ? 'bg-[#E0A526] text-[#0e1410]'
                  : 'text-[#111813]/80 hover:text-[#111813]'
              }`}
            >
              {isHi ? '1.0x सामान्य' : '1.0x Normal'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Playback Status & Honest Browser Capability Notice */}
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
          speech.status === 'playing' || speech.status === 'paused'
            ? 'bg-[#111813] text-[#f4f0e6] border-[#111813]'
            : speech.status === 'error' || !speech.supported
              ? 'bg-[#BA1A1A]/8 text-[#7F1D1D] border-[#BA1A1A]/25'
              : 'bg-[#f4f0e6] text-[#343f36] border-[#111813]/12'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`material-symbols-outlined text-[20px] shrink-0 ${
              speech.status === 'playing'
                ? 'text-[#E0A526]'
                : speech.status === 'error' || !speech.supported
                  ? 'text-[#BA1A1A]'
                  : 'text-[#1B4332]'
            }`}
            aria-hidden="true"
          >
            {speech.status === 'playing'
              ? 'graphic_eq'
              : speech.status === 'paused'
                ? 'pause_circle'
                : speech.status === 'error' || !speech.supported
                  ? 'volume_off'
                  : 'record_voice_over'}
          </span>
          <span className="font-medium leading-snug">
            {!speech.supported
              ? isHi
                ? 'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है। आप नीचे पूरा परामर्श पढ़ सकते हैं।'
                : 'Spoken audio playback is not supported in this browser. Full English and Hindi advisories remain readable below.'
              : speech.status === 'error' && speech.errorMessage
                ? speech.errorMessage
                : speech.status === 'playing' && activeAdvisory
                  ? speech.activeLang === 'hi'
                    ? `चल रहा है (हिंदी): ${activeAdvisory.title.hi}`
                    : `Speaking (English): ${activeAdvisory.title.en}`
                  : speech.status === 'paused' && activeAdvisory
                    ? speech.activeLang === 'hi'
                      ? `रोका गया (हिंदी): ${activeAdvisory.title.hi}`
                      : `Paused (English): ${activeAdvisory.title.en}`
                    : missingSelectedVoice
                      ? isHi
                        ? 'इस डिवाइस पर अलग से हिंदी आवाज़ नहीं मिली। सुनें दबाने पर ब्राउज़र अपनी उपलब्ध आवाज़ से चलाने की कोशिश करेगा।'
                        : 'No dedicated English (India) voice detected on this device; your browser will use its default voice.'
                      : isHi
                        ? 'किसी भी परामर्श को हिंदी या अंग्रेजी में सुनने के लिए “सुनें” दबाएं।'
                        : 'Tap “Listen” on any alert below to play it aloud in English or Hindi.'}
          </span>
        </div>

        {(speech.status === 'playing' || speech.status === 'paused') && activeAdvisory && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                speech.status === 'playing' ? speech.pause() : speech.resume()
              }
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded bg-[#E0A526] text-[#0e1410] text-xs font-semibold hover:bg-[#f0b83a] transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {speech.status === 'playing' ? 'pause' : 'play_arrow'}
              </span>
              <span>
                {speech.status === 'playing'
                  ? speech.activeLang === 'hi'
                    ? 'रोकें'
                    : 'Pause'
                  : speech.activeLang === 'hi'
                    ? 'आगे सुनें'
                    : 'Resume'}
              </span>
            </button>
            <button
              type="button"
              onClick={speech.stop}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded border border-[#f4f0e6]/30 text-[#f4f0e6] text-xs font-semibold hover:bg-[#f4f0e6]/10 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                stop
              </span>
              <span>{speech.activeLang === 'hi' ? 'बंद करें' : 'Stop'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Advisory Cards Grid */}
      <div className={`grid ${gridColsClass} gap-4`}>
        {advisories.map((advisory) => {
          const sev = SEVERITY_STYLES[advisory.severity];
          const isThisActive = speech.activeId === advisory.id;
          const isThisPlayingPrimary =
            isThisActive && speech.activeLang === audioLang && speech.status === 'playing';
          const isThisPausedPrimary =
            isThisActive && speech.activeLang === audioLang && speech.status === 'paused';
          const alternateLang: 'en' | 'hi' = audioLang === 'en' ? 'hi' : 'en';
          const isThisPlayingAlternate =
            isThisActive &&
            speech.activeLang === alternateLang &&
            speech.status === 'playing';

          return (
            <article
              key={advisory.id}
              className={`rounded-lg border p-5 flex flex-col justify-between gap-5 transition-colors ${
                isThisActive
                  ? 'border-[#E0A526] bg-[#fffdf7] ring-1 ring-[#E0A526]/40'
                  : 'border-[#111813]/12 bg-[#f4f0e6]/60'
              }`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-semibold ${sev.badge}`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      {sev.icon}
                    </span>
                    <span>{isHi ? sev.labelHi : sev.labelEn}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#475249]">
                    {advisory.category[audioLang]}
                  </span>
                </div>

                <h4
                  className={`text-lg font-semibold text-[#111813] ${
                    isHi ? 'leading-snug' : 'leading-tight'
                  }`}
                >
                  {advisory.title[audioLang]}
                </h4>

                <p className="text-sm text-[#343f36] leading-relaxed">
                  {advisory.summary[audioLang]}
                </p>

                <div className="pt-2 border-t border-[#111813]/10 text-xs text-[#263128] leading-relaxed">
                  <span className="font-semibold text-[#111813]">
                    {isHi ? 'करने योग्य उपाय: ' : 'Action: '}
                  </span>
                  <span>{advisory.action[audioLang]}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <div className="text-[11px] font-medium text-[#475249] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    location_on
                  </span>
                  <span>{advisory.region[audioLang]}</span>
                </div>

                <div className="flex items-stretch gap-2">
                  <button
                    type="button"
                    disabled={!speech.supported}
                    onClick={() => handlePlay(advisory, audioLang)}
                    aria-label={
                      isThisPlayingPrimary
                        ? `Pause ${audioLang === 'hi' ? 'Hindi' : 'English'} advisory: ${advisory.title.en}`
                        : `Listen in ${audioLang === 'hi' ? 'Hindi' : 'English'} to ${advisory.title.en}`
                    }
                    className={`flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-md text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isThisPlayingPrimary
                        ? 'bg-[#E0A526] text-[#0e1410] hover:bg-[#f0b83a]'
                        : 'bg-[#111813] text-[#f4f0e6] hover:bg-[#1B4332]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {isThisPlayingPrimary
                        ? 'pause'
                        : isThisPausedPrimary
                          ? 'play_arrow'
                          : 'volume_up'}
                    </span>
                    <span>
                      {isThisPlayingPrimary
                        ? isHi
                          ? 'रोकें'
                          : 'Pause'
                        : isThisPausedPrimary
                          ? isHi
                            ? 'आगे सुनें'
                            : 'Resume'
                          : isHi
                            ? 'हिंदी में सुनें'
                            : 'Listen in EN'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!speech.supported}
                    onClick={() => handlePlay(advisory, alternateLang)}
                    aria-label={`Listen in ${alternateLang === 'hi' ? 'Hindi' : 'English'} to ${advisory.title.en}`}
                    className={`inline-flex items-center justify-center gap-1 min-h-[48px] px-3.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                      isThisPlayingAlternate
                        ? 'bg-[#E0A526] text-[#0e1410] border-[#E0A526]'
                        : 'border-[#111813]/25 bg-transparent text-[#111813] hover:border-[#111813]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isThisPlayingAlternate ? 'pause' : 'translate'}
                    </span>
                    <span>{alternateLang === 'hi' ? 'हिंदी' : 'EN'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Subtle footer shortcut */}
      {onOpenScanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#111813]/12 text-xs text-[#475249]">
          <span>
            {isHi
              ? 'ऑफ़लाइन सलाह आपके फ़ोन के इनबिल्ट स्पीच इंजन से चलती है।'
              : 'Uses your device’s built-in speech engine so advisories work offline without streaming audio.'}
          </span>
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-1 font-semibold text-[#111813] hover:text-[#1B4332] underline underline-offset-4 cursor-pointer min-h-[36px]"
          >
            <span>{isHi ? 'नई पत्ती स्कैन करें' : 'Scan another leaf'}</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
