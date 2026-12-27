import type { RoleCopy } from '../../i18n/roleTranslations';

export function LoadingView({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="rounded-lg bg-[#faf7f0]/95 border border-[#111813]/15 p-8 flex flex-col items-center justify-center gap-3 text-[#111813]"
    >
      <span
        className="material-symbols-outlined text-[34px] text-[#1B4332] animate-spin"
        aria-hidden="true"
      >
        progress_activity
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

export function EmptyView({
  icon = 'inbox',
  message,
  actionLabel,
  onAction,
}: {
  icon?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-lg bg-[#faf7f0]/95 border border-[#111813]/15 p-8 flex flex-col items-center justify-center gap-3 text-center text-[#111813]">
      <span
        className="material-symbols-outlined text-[34px] text-[#5b645d]"
        aria-hidden="true"
      >
        {icon}
      </span>
      <p className="text-sm text-[#475249] max-w-xs">{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="min-h-[48px] px-5 rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold hover:bg-[#f0b83a] cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorView({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-lg bg-[#ffd6d2] border border-[#BA1A1A]/35 p-6 flex flex-col items-center justify-center gap-3 text-center text-[#6b110d]"
    >
      <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
        error
      </span>
      <p className="text-sm font-medium max-w-sm">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-[48px] px-5 rounded-md bg-[#111813] text-[#f4f0e6] text-sm font-semibold hover:bg-[#1B4332] cursor-pointer"
      >
        {retryLabel}
      </button>
    </div>
  );
}

export function OfflineSyncBanner({
  isOnline,
  pendingCount,
  syncing,
  copy,
}: {
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  copy: RoleCopy;
}) {
  if (isOnline && pendingCount === 0 && !syncing) return null;

  return (
    <div
      role="status"
      className={`rounded-md px-4 py-3 border text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2 ${
        !isOnline
          ? 'bg-[#3a2807]/95 border-[#E0A526] text-[#f8e7b8]'
          : 'bg-[#1B4332]/95 border-[#52b788]/50 text-[#d8f3dc]'
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`material-symbols-outlined text-[18px] shrink-0 ${
            syncing ? 'animate-spin' : ''
          }`}
          aria-hidden="true"
        >
          {!isOnline ? 'cloud_off' : syncing ? 'sync' : 'schedule'}
        </span>
        <span className="font-medium">
          {!isOnline
            ? copy.offlineBanner
            : syncing
              ? copy.syncingActions
              : `${pendingCount} ${copy.queuedActionsLabel}`}
        </span>
      </div>
      {pendingCount > 0 && (
        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-black/25">
          {pendingCount} queued
        </span>
      )}
    </div>
  );
}
