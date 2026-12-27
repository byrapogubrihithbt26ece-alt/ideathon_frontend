import { useCallback } from 'react';

export function readDeepLinkParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

export function writeDeepLinkParams(updates: Record<string, string | null | undefined>): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  for (const [key, val] of Object.entries(updates)) {
    if (val === null || val === undefined || val === '') {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, val);
    }
  }
  window.history.replaceState({}, '', url.toString());
}

export function useCopyDeepLink() {
  return useCallback(async (overrides?: Record<string, string | null | undefined>): Promise<string> => {
    if (overrides) {
      writeDeepLinkParams(overrides);
    }
    const link = window.location.href;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
    return link;
  }, []);
}
