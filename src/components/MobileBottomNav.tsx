import { AppScreen, Language, UI_COPY } from '../data/cropData';

interface MobileBottomNavProps {
  activeScreen: AppScreen;
  language: Language;
  onNavigate: (screen: AppScreen) => void;
}

export function MobileBottomNav({
  activeScreen,
  language,
  onNavigate,
}: MobileBottomNavProps) {
  const t = UI_COPY[language];

  const items: { id: AppScreen; label: string; icon: string }[] = [
    { id: 'farmer-home', label: t.navHome, icon: 'home' },
    { id: 'ai-diagnosis', label: t.navScan, icon: 'photo_camera' },
    { id: 'spread-map', label: t.navMap, icon: 'map' },
    { id: 'residue-market', label: t.navMarket, icon: 'storefront' },
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="sticky bottom-0 z-30 w-full bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-sm py-gutter-sm grid grid-cols-4 items-center shrink-0"
    >
      {items.map((item) => {
        const isActive = activeScreen === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded min-h-[44px] transition-colors duration-state-change cursor-pointer ${
              isActive
                ? 'text-light-primary'
                : 'text-light-on-surface-variant hover:text-light-primary'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                isActive ? 'material-symbols-filled' : ''
              }`}
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <span className="font-label text-label-sm whitespace-nowrap truncate max-w-full">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
