import { Language, UI_COPY } from '../data/cropData';

interface LanguageSwitcherProps {
  language: Language;
  onChange: (lang: Language) => void;
}

export function LanguageSwitcher({ language, onChange }: LanguageSwitcherProps) {
  const options: { id: Language; label: string }[] = [
    { id: 'en', label: 'EN' },
    { id: 'hi', label: 'हिं' },
    { id: 'pa', label: 'ਪੰ' },
  ];

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center rounded-full bg-light-surface-container-lowest border border-light-outline-variant p-0.5 shrink-0"
    >
      {options.map((opt) => {
        const active = language === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`px-gutter-sm py-1 rounded-full font-label text-label-sm whitespace-nowrap transition-colors duration-state-change cursor-pointer ${
              active
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface UtilityTopRowProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

export function UtilityTopRow({ language, onLanguageChange }: UtilityTopRowProps) {
  const t = UI_COPY[language];
  return (
    <div className="flex items-center justify-between gap-gutter-sm">
      <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container min-w-0">
        <span
          role="status"
          aria-label="Offline capture ready"
          className="inline-block w-2.5 h-2.5 rounded-full bg-light-primary shrink-0"
        />
        <span className="font-label text-label-md truncate">{t.locationBadge}</span>
      </div>
      <LanguageSwitcher language={language} onChange={onLanguageChange} />
    </div>
  );
}
