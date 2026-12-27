import type { LocalUser } from '../data/mockServices';
import { Language, LANGUAGE_OPTIONS, UI_COPY } from '../data/cropData';
import { PWAInstallButton } from './PWAInstallButton';

export type WebPage =
  | 'home'
  | 'scanner'
  | 'market'
  | 'map'
  | 'officer';

interface WebNavbarProps {
  activePage: WebPage;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (page: WebPage) => void;
  isOnline?: boolean;
  pendingCount?: number;
  user?: LocalUser | null;
  isDemoMode?: boolean;
  onOpenAuth?: () => void;
}

export function WebNavbar({
  activePage,
  language,
  onLanguageChange,
  onNavigate,
  isOnline = true,
  pendingCount = 0,
  user = null,
  isDemoMode = true,
  onOpenAuth,
}: WebNavbarProps) {
  const isHomeHero = activePage === 'home';
  const t = UI_COPY[language];

  const navLinks: { id: WebPage; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'scanner', label: 'AI Scanner' },
    { id: 'market', label: 'Residue Market' },
    { id: 'map', label: 'Outbreak Map' },
    { id: 'officer', label: 'Officer HQ' },
  ];

  return (
    <header
      className={`w-full z-40 transition-colors duration-200 bg-[#0a0c08]/85 backdrop-blur-md border-b border-white/12 text-[#f4f0e6] ${
        isHomeHero ? 'fixed top-0 inset-x-0' : 'sticky top-0'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
        {/* Single text element wordmark — no look-alike yellow box or badge */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="whitespace-nowrap shrink-0 cursor-pointer text-lg sm:text-xl font-bold tracking-tight text-[#f4f0e6]"
          style={{ fontFamily: 'var(--font-editorial-serif)' }}
        >
          CropCycle AI
        </button>

        {/* Primary Navigation Links */}
        <nav
          aria-label="Main website navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-title font-semibold"
        >
          {navLinks.map((link) => {
            const active = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(link.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-state-change cursor-pointer ${
                  active
                    ? 'text-[#f4f0e6] border-[#E0A526]'
                    : 'text-[#f4f0e6]/75 border-transparent hover:text-[#f4f0e6] hover:border-white/30'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right Zone: Online/Offline status + Language switcher + Login + Install */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            role="status"
            aria-label={isOnline ? t.onlineLabel : t.offlineLabel}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap border ${
              isOnline
                ? 'border-[#52b788]/40 bg-[#1B4332]/60 text-[#d8f3dc]'
                : 'border-[#E0A526]/60 bg-[#3a2807]/80 text-[#f8d78a]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-[#52b788]' : 'bg-[#E0A526] animate-pulse'
              }`}
              aria-hidden="true"
            />
            <span>{isOnline ? t.onlineLabel : t.offlineLabel}</span>
            {pendingCount > 0 && (
              <span className="font-mono text-[10px] opacity-90">({pendingCount})</span>
            )}
          </span>

          <div
            role="group"
            aria-label="Select language"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md border border-white/20 bg-black/35"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={opt.label}
                  aria-pressed={active}
                  onClick={() => onLanguageChange(opt.id)}
                  className={`min-h-[34px] px-1.5 sm:px-2.5 rounded text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E0A526] text-[#0e1410]'
                      : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                  }`}
                >
                  {opt.short}
                </button>
              );
            })}
          </div>

          <PWAInstallButton />

          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 sm:px-3 rounded-md border border-white/25 bg-black/35 text-xs font-semibold text-[#f4f0e6] hover:border-[#E0A526] hover:text-[#E0A526] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {user ? 'verified_user' : 'person'}
              </span>
              <span className="hidden sm:inline">
                {user
                  ? user.name || user.phone || user.email?.split('@')[0] || 'Account'
                  : t.loginLabel}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle status bar for Demo mode or offline queued scans */}
      {(isDemoMode || !isOnline || pendingCount > 0) && (
        <div className="w-full border-t border-white/10 bg-[#141c16]/95 px-4 sm:px-6 lg:px-8 py-1.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#e2dfd3]/90">
            <div className="flex flex-wrap items-center gap-3">
              {!isOnline && (
                <span className="inline-flex items-center gap-1 text-[#f8d78a] font-semibold">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    cloud_off
                  </span>
                  {t.offlineLabel} — {t.offlineCaptureNote}
                </span>
              )}
              {pendingCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[#E0A526] font-semibold">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    schedule
                  </span>
                  {pendingCount} queued scan{pendingCount === 1 ? '' : 's'} waiting for internet
                </span>
              )}
            </div>
            {isDemoMode && (
              <span className="inline-flex items-center gap-1 text-[#cbd5cc]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E0A526]" aria-hidden="true" />
                {t.demoModeLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile website navigation"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto no-scrollbar border-t border-white/10 text-[#f4f0e6] pt-2"
      >
        {navLinks.map((link) => {
          const active = activePage === link.id;
          return (
            <button
              key={link.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(link.id)}
              className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded text-xs font-label transition-colors cursor-pointer ${
                active ? 'bg-[#E0A526] text-[#0e1410]' : 'text-[#f4f0e6]/80'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

interface WebFooterProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (page: WebPage) => void;
}

export function WebFooter({
  language,
  onLanguageChange,
  onNavigate,
}: WebFooterProps) {
  return (
    <footer className="relative z-10 w-full border-t border-white/12 bg-[#0a0c08]/88 backdrop-blur-md text-[#f4f0e6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <span
            className="text-xl font-bold text-[#f4f0e6]"
            style={{ fontFamily: 'var(--font-editorial-serif)' }}
          >
            CropCycle AI
          </span>
          <p className="font-body text-body-md text-[#f4f0e6]/70">
            Kathua District, Jammu &amp; Kashmir · Offline Capture (AI Analysis When Back Online) &amp; Residue Routing
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 font-label text-label-md text-[#f4f0e6]/75"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#E0A526] cursor-pointer transition-colors"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('scanner')}
            className="hover:text-[#E0A526] cursor-pointer transition-colors"
          >
            AI Scanner
          </button>
          <button
            type="button"
            onClick={() => onNavigate('market')}
            className="hover:text-[#E0A526] cursor-pointer transition-colors"
          >
            Residue Market
          </button>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="hover:text-[#E0A526] cursor-pointer transition-colors"
          >
            Outbreak Map
          </button>
          <button
            type="button"
            onClick={() => onNavigate('officer')}
            className="hover:text-[#E0A526] cursor-pointer transition-colors"
          >
            Officer HQ
          </button>
        </nav>

        <div
          role="group"
          aria-label="Footer language switcher"
          className="flex flex-wrap items-center gap-2 font-label text-label-md text-[#f4f0e6]/75"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onLanguageChange(opt.id)}
              className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                language === opt.id
                  ? 'text-[#E0A526] underline underline-offset-4'
                  : 'hover:text-[#f4f0e6]'
              }`}
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
}
