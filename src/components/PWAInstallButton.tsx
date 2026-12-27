import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-md border border-[#E0A526]/60 bg-[#E0A526]/15 text-[#E0A526] text-xs font-semibold hover:bg-[#E0A526] hover:text-[#0e1410] transition-colors cursor-pointer whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          download
        </span>
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-md border border-white/25 text-[#f4f0e6] text-xs font-semibold hover:border-[#E0A526] transition-colors cursor-pointer whitespace-nowrap"
        >
          Install App
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div className="w-full max-w-sm rounded-lg bg-[#faf7f0] text-[#111813] p-6 shadow-xl border border-[#111813]/20">
              <h3 className="text-lg font-semibold">Install CropCycle AI</h3>
              <p className="mt-2 text-sm text-[#343f36] leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full min-h-[42px] rounded-md bg-[#111813] text-[#f4f0e6] text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
