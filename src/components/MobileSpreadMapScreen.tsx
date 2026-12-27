import { lazy, Suspense, useEffect, useState } from 'react';
import {
  AppScreen,
  Language,
  VillageNode,
} from '../data/cropData';
import { UtilityTopRow } from './MobileHeader';
import { MobileBottomNav } from './MobileBottomNav';

const KathuaMapCanvas = lazy(() => import('./KathuaMapCanvas'));

interface MobileSpreadMapScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  villages: VillageNode[];
  onNavigate: (screen: AppScreen) => void;
}

export function MobileSpreadMapScreen({
  language,
  onLanguageChange,
  villages,
  onNavigate,
}: MobileSpreadMapScreenProps) {
  const [selectedId, setSelectedId] = useState<string>(villages[0]?.id ?? '');
  const selected = villages.find((v) => v.id === selectedId) ?? villages[0];

  useEffect(() => {
    if (!villages.some((v) => v.id === selectedId) && villages[0]) {
      setSelectedId(villages[0].id);
    }
  }, [villages, selectedId]);

  const setSelected = (v: VillageNode) => setSelectedId(v.id);

  return (
    <div className="min-h-full w-full bg-light-surface flex flex-col justify-between">
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
        <UtilityTopRow language={language} onLanguageChange={onLanguageChange} />
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface">
              Local Spread Map
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Kathua District • OpenStreetMap Live
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('officer-dashboard')}
            className="shrink-0 inline-flex items-center gap-1 px-gutter-md py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              open_in_full
            </span>
            <span>HQ Map</span>
          </button>
        </div>
      </header>

      <main className="flex-1 px-page-margin py-gutter-md flex flex-col gap-gutter-md">
        {/* Interactive MapLibre GL Map */}
        <div className="relative h-80 rounded-lg overflow-hidden border border-light-outline-variant bg-[#141c16]">
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center text-sm text-[#f4f0e6]">
                Loading map...
              </div>
            }
          >
            <KathuaMapCanvas
              villages={villages}
              selectedId={selected.id}
              onSelectVillage={setSelected}
              className="w-full h-full"
            />
          </Suspense>
        </div>

        {/* Selected Cluster Card */}
        <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                {selected.name}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {selected.threatSummary}
              </p>
            </div>
            <span
              className={`shrink-0 px-gutter-md py-1 rounded-full font-label text-label-sm ${
                selected.riskLevel === 'high'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : selected.riskLevel === 'medium'
                    ? 'bg-light-warning-container text-light-on-warning-container'
                    : 'bg-light-success-container text-light-on-success-container'
              }`}
            >
              {selected.riskLevel === 'high'
                ? 'High Risk'
                : selected.riskLevel === 'medium'
                  ? 'Amber Zone'
                  : 'Safe / Clean'}
            </span>
          </div>
          <p className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
            {selected.latLng}
          </p>
          <p className="font-body text-body-md text-light-on-surface">
            {selected.riskLabel}. {selected.cleanTons} tons of clean residue registered across {selected.farmersCount} farmers.
          </p>
        </section>

        {/* Cluster Quick Selector Buttons */}
        <div className="grid grid-cols-2 gap-gutter-sm">
          {villages.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelected(v)}
              className={`p-gutter-md rounded-md border text-left transition-colors cursor-pointer ${
                v.id === selected.id
                  ? 'bg-light-primary-container border-light-primary text-light-on-primary-container'
                  : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
              }`}
            >
              <span className="block font-title text-title-md truncate">{v.name}</span>
              <span className="block font-label text-label-sm opacity-80 tabular-nums">
                {v.cases > 0 ? `${v.cases} active reports` : `${v.cleanTons} t clean`}
              </span>
            </button>
          ))}
        </div>
      </main>

      <MobileBottomNav
        activeScreen="spread-map"
        language={language}
        onNavigate={onNavigate}
      />
    </div>
  );
}
