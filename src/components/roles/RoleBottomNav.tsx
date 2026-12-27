export interface RoleNavTab<T extends string> {
  id: T;
  label: string;
  icon: string;
  badge?: number;
}

interface RoleBottomNavProps<T extends string> {
  tabs: ReadonlyArray<RoleNavTab<T>>;
  activeTab: T;
  onSelect: (tab: T) => void;
  ariaLabel: string;
}

/**
 * Simple mobile-first bottom navigation bar for Farmer, Officer, and Buyer portals.
 * Every tap target is >= 48px tall with an icon and short visible label.
 */
export function RoleBottomNav<T extends string>({
  tabs,
  activeTab,
  onSelect,
  ariaLabel,
}: RoleBottomNavProps<T>) {
  return (
    <nav
      aria-label={ariaLabel}
      className="fixed bottom-0 inset-x-0 z-40 bg-[#0a0c08]/95 backdrop-blur-md border-t border-white/15 text-[#f4f0e6]"
    >
      <div
        className="max-w-3xl mx-auto grid"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelect(tab.id)}
              className={`relative min-h-[60px] px-1 py-2 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active
                  ? 'text-[#E0A526] bg-white/5'
                  : 'text-[#f4f0e6]/75 hover:text-[#f4f0e6]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {tab.icon}
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BA1A1A] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
