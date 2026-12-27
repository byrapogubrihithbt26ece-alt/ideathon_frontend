import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvisoryAudioLang,
  getSpeechLocale,
  hasMatchingVoice,
  pickPreferredVoice,
} from '../utils/advisorySpeech';

export type SpeechPlaybackStatus =
  | 'idle'
  | 'playing'
  | 'paused'
  | 'unsupported'
  | 'error';

export interface AdvisorySpeechController {
  supported: boolean;
  status: SpeechPlaybackStatus;
  activeId: string | null;
  activeLang: AdvisoryAudioLang | null;
  errorMessage: string | null;
  voicesLoaded: boolean;
  hasVoiceFor: (lang: AdvisoryAudioLang) => boolean;
  speak: (params: {
    id: string;
    text: string;
    lang: AdvisoryAudioLang;
    rate?: number;
  }) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

export function useAdvisorySpeech(): AdvisorySpeechController {
  const supported =
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [status, setStatus] = useState<SpeechPlaybackStatus>(
    supported ? 'idle' : 'unsupported',
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeLang, setActiveLang] = useState<AdvisoryAudioLang | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voicesLoaded, setVoicesLoaded] = useState<boolean>(false);

  const sessionRef = useRef<number>(0);

  useEffect(() => {
    if (!supported) return;

    const synth = window.speechSynthesis;
    const syncVoices = () => {
      const nextVoices = synth.getVoices();
      setVoices(nextVoices);
      if (nextVoices.length > 0) {
        setVoicesLoaded(true);
      }
    };

    syncVoices();
    const fallbackTimer = window.setTimeout(() => {
      syncVoices();
      setVoicesLoaded(true);
    }, 600);

    synth.addEventListener?.('voiceschanged', syncVoices);

    return () => {
      window.clearTimeout(fallbackTimer);
      synth.removeEventListener?.('voiceschanged', syncVoices);
      sessionRef.current += 1;
      synth.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setActiveId(null);
    setActiveLang(null);
    setErrorMessage(null);
    setStatus(supported ? 'idle' : 'unsupported');
  }, [supported]);

  const pause = useCallback(() => {
    if (!supported) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
    }
    setStatus('paused');
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    setStatus('playing');
  }, [supported]);

  const speak = useCallback(
    ({
      id,
      text,
      lang,
      rate = 0.94,
    }: {
      id: string;
      text: string;
      lang: AdvisoryAudioLang;
      rate?: number;
    }) => {
      if (!supported) {
        setStatus('unsupported');
        setErrorMessage(
          'Audio playback is not supported in this browser. You can still read the advisory text below.',
        );
        return;
      }

      const synth = window.speechSynthesis;
      sessionRef.current += 1;
      const currentSession = sessionRef.current;

      synth.cancel();

      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = getSpeechLocale(lang);
      utterance.rate = rate;
      utterance.pitch = 1;

      const availableVoices = synth.getVoices().length > 0 ? synth.getVoices() : voices;
      const preferredVoice = pickPreferredVoice(availableVoices, lang);
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      setActiveId(id);
      setActiveLang(lang);
      setErrorMessage(null);
      setStatus('playing');

      utterance.onend = () => {
        if (sessionRef.current !== currentSession) return;
        setActiveId(null);
        setActiveLang(null);
        setStatus('idle');
      };

      utterance.onerror = (event) => {
        if (sessionRef.current !== currentSession) return;
        const reason = event.error;
        if (reason === 'canceled' || reason === 'interrupted') {
          return;
        }
        setActiveId(null);
        setActiveLang(null);
        setStatus('error');
        setErrorMessage(
          lang === 'hi'
            ? 'इस डिवाइस पर हिंदी आवाज़ उपलब्ध नहीं है या ऑडियो चलाने में त्रुटि आई।'
            : 'Audio playback could not start on this device. Please try again.',
        );
      };

      try {
        synth.speak(utterance);
      } catch {
        setActiveId(null);
        setActiveLang(null);
        setStatus('error');
        setErrorMessage(
          lang === 'hi'
            ? 'इस ब्राउज़र में ऑडियो चलाया नहीं जा सका।'
            : 'Unable to start speech playback in this browser.',
        );
      }
    },
    [supported, voices],
  );

  const hasVoiceFor = useCallback(
    (lang: AdvisoryAudioLang) => hasMatchingVoice(voices, lang),
    [voices],
  );

  return {
    supported,
    status,
    activeId,
    activeLang,
    errorMessage,
    voicesLoaded,
    hasVoiceFor,
    speak,
    pause,
    resume,
    stop,
  };
}
