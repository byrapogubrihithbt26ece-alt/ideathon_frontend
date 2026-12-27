import { lazy, Suspense, useEffect, useState } from 'react';
import { VillageNode } from '../data/cropData';
import { WebPage } from './WebLayout';
import { EditorialBackdrop } from './EditorialBackdrop';

const KathuaMapCanvas = lazy(() => import('./KathuaMapCanvas'));

interface WebMapPageProps {
  villages: VillageNode[];
  onNavigate: (page: WebPage) => void;
}

export function WebMapPage({ villages, onNavigate }: WebMapPageProps) {
  const [selectedId, setSelectedId] = useState<string>(villages[0]?.id ?? '');
  const selected = villages.find((v) => v.id === selectedId) ?? villages[0];

  useEffect(() => {
    if (!villages.some((v) => v.id === selectedId) && villages[0]) {
      setSelectedId(villages[0].id);
    }
  }, [villages, selectedId]);

  const setSelected = (node: VillageNode) => {
    setSelectedId(node.id);
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-4rem)] text-light-on-surface">
      <EditorialBackdrop imageSrc="/src/assets/images/bg_map_valley_1797705123645.jpg" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/15 text-[#f4f0e6]">
          <div>
            <div className="flex items-center gap-2 text-xs font-label text-[#f4f0e6]/80 mb-2">
              <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
              <span>Kathua District</span>
              <span aria-hidden="true"> · </span>
              <span>32.3865° N, 75.5180° E</span>
              <span aria-hidden="true"> · </span>
              <span>OpenStreetMap Live</span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-semibold leading-tight text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              Outbreak &amp; Wind Spread Map
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('officer')}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-[#E0A526] text-[#0e1410] font-label text-label-md hover:bg-[#f0b83a] transition-colors cursor-pointer self-start md:self-auto"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              dashboard
            </span>
            <span>Open Officer Command Center</span>
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* MapLibre GL Interactive Map Canvas */}
          <section className="lg:col-span-8 relative min-h-[460px] lg:min-h-[560px] rounded-lg border border-white/25 shadow-xl overflow-hidden bg-[#141c16]">
            <Suspense
              fallback={
                <div className="w-full h-full min-h-[460px] lg:min-h-[560px] flex flex-col items-center justify-center gap-2 text-[#f4f0e6]">
                  <span
                    className="material-symbols-outlined text-[32px] animate-spin text-[#E0A526]"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>
                  <span className="text-sm font-medium">Loading Kathua outbreak map...</span>
                </div>
              }
            >
              <KathuaMapCanvas
                villages={villages}
                selectedId={selected.id}
                onSelectVillage={setSelected}
                className="w-full h-full min-h-[460px] lg:min-h-[560px]"
              />
            </Suspense>

            {/* Severity Legend */}
            <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-3 rounded-md bg-[#0e1410]/88 backdrop-blur-md border border-white/20 px-3 py-2 text-xs text-[#f4f0e6]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#BA1A1A] border border-white" />
                High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] border border-white" />
                Moderate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1B4332] border border-white" />
                Safe / Clean
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#274E3D] border border-white" />
                Hub
              </span>
            </div>
          </section>

          {/* Right Cluster Directory & Inspector */}
          <aside className="lg:col-span-4 flex flex-col gap-5">
            <div className="rounded-lg border border-[#111813]/15 bg-[#faf7f0]/94 backdrop-blur-md shadow-lg p-6 flex flex-col gap-3">
              <span
                className={`font-label text-label-sm ${
                  selected.riskLevel === 'high'
                    ? 'text-light-error'
                    : selected.riskLevel === 'medium'
                      ? 'text-light-warning'
                      : 'text-light-primary'
                }`}
              >
                {selected.riskLabel}
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {selected.name}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {selected.threatSummary}
              </p>
              <p className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                {selected.latLng}
              </p>
              <div className="pt-3 border-t border-light-surface-container grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant">
                    Clean Residue
                  </span>
                  <span className="font-mono text-title-md text-light-primary tabular-nums">
                    {selected.cleanTons} t
                  </span>
                </div>
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant">
                    Registered Farms
                  </span>
                  <span className="font-mono text-title-md text-light-on-surface tabular-nums">
                    {selected.farmersCount}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="font-label text-label-md text-[#f4f0e6]/85 px-1">
                Kathua Clusters
              </h3>
              {villages.map((v) => {
                const active = v.id === selected.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelected(v)}
                    className={`w-full text-left p-4 rounded-md border flex items-center justify-between gap-3 transition-colors cursor-pointer backdrop-blur-md ${
                      active
                        ? 'bg-[#faf7f0] border-[#E0A526] ring-2 ring-[#E0A526]'
                        : 'bg-[#faf7f0]/90 border-white/20 hover:border-[#E0A526]'
                    }`}
                  >
                    <div>
                      <span className="block font-title text-title-md text-light-on-surface">
                        {v.name}
                      </span>
                      <span className="block font-body text-xs text-light-on-surface-variant">
                        {v.crop} · {v.cleanTons} t clean
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-light-on-surface">
                      {v.cases > 0 ? `${v.cases} alerts` : 'Clean'}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
