import { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';

export interface TourStep {
  title: string;
  body: string;
  tip?: string;
}

const DEFAULT_STEPS: TourStep[] = [
  {
    title: 'Welcome to CropCycle AI',
    body: 'Diagnose crop diseases & invasive weeds, safely route residue to verified buyers, and monitor outbreaks in real time.',
    tip: 'Press Ctrl+K (or Cmd+K) anywhere to open the Command Palette.',
  },
  {
    title: 'Command Palette & Deep Links',
    body: 'Jump between Scanner, Market, Spread Map, and Platform Console instantly. Share exact filters using the Copy Deep Link button.',
    tip: 'URL parameters sync automatically so bookmarks restore your exact view.',
  },
  {
    title: 'Security & Reliability Console',
    body: 'Inspect the WAF Firewall, DDoS rate limits, SSRF & Egress controls, mTLS status, Field Encryption, Expiring Signed URLs, and Multi-Region Failover.',
    tip: 'Click the Shield button in the bottom-right corner anytime.',
  },
  {
    title: 'Priority Queues, SSE & Bulk Actions',
    body: 'Enqueue Payment (Priority 1) jobs ahead of Alerts and Analytics, watch live Server-Sent Events, autosave drafts, and run bulk actions on records.',
  },
];

interface OnboardingTourProps {
  open: boolean;
  onClose: () => void;
  steps?: TourStep[];
}

export function OnboardingTour({ open, onClose, steps = DEFAULT_STEPS }: OnboardingTourProps) {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;
  const step = steps[stepIndex] ?? steps[0];
  const isLast = stepIndex >= steps.length - 1;

  const handleFinish = () => {
    setStepIndex(0);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('cropcycle_onboarding_done', '1');
      } catch {
        // Ignore storage errors
      }
    }
    onClose();
  };

  return (
    <div
      className="fixed bottom-20 left-6 z-[95] w-[min(92vw,390px)] rounded-2xl border border-emerald-200 bg-white p-5 shadow-2xl"
      role="dialog"
      aria-label="Onboarding Tour"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          Step {stepIndex + 1} of {steps.length}
        </div>
        <button
          type="button"
          onClick={handleFinish}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Dismiss tour"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h3 className="mt-3 text-base font-semibold text-slate-900">{step.title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
      {step.tip && (
        <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <strong>Tip:</strong> {step.tip}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-1">
          {steps.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex ? 'w-5 bg-emerald-600' : 'w-1.5 bg-slate-200'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
          )}
          <button
            type="button"
            onClick={isLast ? handleFinish : () => setStepIndex((i) => i + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {isLast ? 'Finish' : 'Next'} {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
