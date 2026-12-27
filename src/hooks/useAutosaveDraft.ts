import { useCallback, useEffect, useState } from 'react';

export function useAutosaveDraft<T>(key: string, initialValue: T, delayMs = 600) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const saved = window.localStorage.getItem(key);
      if (!saved) return initialValue;
      const parsed = JSON.parse(saved) as { value: T };
      return parsed.value ?? initialValue;
    } catch {
      return initialValue;
    }
  });

  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(key);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as { savedAt?: string };
      return parsed.savedAt ?? null;
    } catch {
      return null;
    }
  });

  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setStatus('saving');
    const timer = window.setTimeout(() => {
      try {
        const savedAt = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        window.localStorage.setItem(key, JSON.stringify({ value, savedAt }));
        setLastSavedAt(savedAt);
        setStatus('saved');
      } catch {
        setStatus('idle');
      }
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [key, value, delayMs]);

  const clearDraft = useCallback(() => {
    setValue(initialValue);
    setLastSavedAt(null);
    setStatus('idle');
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    }
  }, [initialValue, key]);

  return { value, setValue, lastSavedAt, status, clearDraft };
}
