import { useState } from 'react';
import {
  AppScreen,
  BroadcastLog,
  FPO_PARTNERS,
  RESIDUE_BUYERS,
  ScheduledOrder,
  STITCH_IMAGES,
  VillageAlertRecord,
  VillageNode,
} from '../data/cropData';
import { SafeImage } from './SafeImage';
import { EditorialBackdrop } from './EditorialBackdrop';

type OfficerTab =
  | 'outbreak-heatmap'
  | 'village-alerts'
  | 'residue-supply-chain'
  | 'fpo-directory';

interface OfficerDashboardScreenProps {
  villages: VillageNode[];
  alerts: VillageAlertRecord[];
  orders: ScheduledOrder[];
  broadcastLogs: BroadcastLog[];
  onBroadcastAlert: (targetCluster: string, advisory: string) => void;
  onUpdateAlertStatus: (id: string, nextSeverity: VillageAlertRecord['severity']) => void;
  onAdvanceOrderStatus: (id: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function OfficerDashboardScreen({
  villages,
  alerts,
  orders,
  broadcastLogs,
  onBroadcastAlert,
  onUpdateAlertStatus,
  onAdvanceOrderStatus,
  onNavigate,
}: OfficerDashboardScreenProps) {
  const [activeTab, setActiveTab] = useState<OfficerTab>('outbreak-heatmap');
  const [selectedVillage, setSelectedVillage] = useState<VillageNode>(villages[0]);
  const [mapLayer, setMapLayer] = useState<'satellite' | 'terrain'>('satellite');
  const [zoom, setZoom] = useState<number>(1);
  const [targetCluster, setTargetCluster] = useState(
    'Nagri Parole + Barnoti (Wind Corridor)',
  );
  const [advisory, setAdvisory] = useState(
    'Fall Armyworm Containment + Biogas Routing',
  );
  const [broadcastFeedback, setBroadcastFeedback] = useState<string | null>(null);
  const [alertFilter, setAlertFilter] = useState<'All' | 'High' | 'Moderate' | 'Resolved'>(
    'All',
  );

  // Derived real-time metrics synced with Farmer App activity
  const totalOutbreaks = Math.max(
    18,
    villages.reduce((sum, v) => sum + v.cases, 0),
  );
  const armywormCount = alerts
    .filter((a) => a.threat.toLowerCase().includes('armyworm') && a.severity !== 'Resolved')
    .reduce((sum, a) => sum + Math.max(1, a.farmsAffected), 0);
  const partheniumCount = alerts
    .filter((a) => a.threat.toLowerCase().includes('parthenium') && a.severity !== 'Resolved')
    .reduce((sum, a) => sum + Math.max(1, a.farmsAffected), 0);

  const extraTons = orders
    .filter((o) => o.mode === 'sell')
    .reduce((sum, o) => {
      const q = parseInt(o.quantityLabel, 10) || 0;
      return sum + Math.round(q / 10);
    }, 0);

  const cleanResidueTons = 428 + Math.max(0, extraTons - 5);
  const burningPreventedTons = 1240 + Math.max(0, extraTons - 5);

  const handleBroadcast = () => {
    onBroadcastAlert(targetCluster, advisory);
    setBroadcastFeedback('Alert Sent to 342 Farmers (HI / PA)');
  };

  const filteredAlerts =
    alertFilter === 'All'
      ? alerts
      : alerts.filter((a) => a.severity === alertFilter);

  const navItems: { id: OfficerTab; label: string; icon: string; badge?: number }[] = [
    { id: 'outbreak-heatmap', label: 'Outbreak Heatmap', icon: 'crisis_alert' },
    {
      id: 'village-alerts',
      label: 'Village Alerts',
      icon: 'notifications_active',
      badge: totalOutbreaks,
    },
    {
      id: 'residue-supply-chain',
      label: 'Residue Supply Chain',
      icon: 'recycling',
    },
    { id: 'fpo-directory', label: 'FPO Directory', icon: 'groups' },
  ];

  return (
    <div className="relative min-h-screen w-full flex flex-col lg:flex-row text-[#f4f0e6]">
      <EditorialBackdrop imageSrc="/src/assets/images/bg_officer_canopy_1797705123915.jpg" />

      {/* Left Sidebar Navigation (240px on desktop) */}
      <aside className="relative z-10 w-full lg:w-60 shrink-0 lg:min-h-screen bg-[#0a0f0c]/74 backdrop-blur-md text-[#f4f0e6] flex flex-col justify-between p-gutter-lg border-b lg:border-b-0 lg:border-r border-white/12">
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand Header */}
          <div className="flex items-center justify-between lg:justify-start gap-gutter-sm px-gutter-sm pt-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-9 h-9 rounded bg-[#E0A526] text-[#0e1410] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  eco
                </span>
              </div>
              <div>
                <span
                  className="block text-lg font-bold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  CropCycle AI
                </span>
                <span className="block font-label text-label-sm text-[#f4f0e6]/70">
                  Kathua District HQ
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('farmer-home')}
              className="lg:hidden inline-flex items-center gap-1 px-gutter-md py-1.5 rounded-full border border-white/25 text-[#f4f0e6] font-label text-label-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Main Site</span>
            </button>
          </div>

          {/* Navigation Links */}
          <nav
            aria-label="Officer dashboard navigation"
            className="flex lg:flex-col gap-gutter-xs overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`shrink-0 lg:w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-md rounded font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                    active
                      ? 'bg-[#E0A526] text-[#0e1410]'
                      : 'text-[#f4f0e6]/80 hover:bg-white/10 hover:text-[#f4f0e6]'
                  }`}
                >
                  <span className="flex items-center gap-gutter-md whitespace-nowrap">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-[24px] h-6 px-gutter-sm rounded-full font-mono text-label-sm tabular-nums ${
                        active
                          ? 'bg-[#0e1410] text-[#f4f0e6]'
                          : 'bg-[#BA1A1A] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Switcher + Officer Profile Footer */}
        <div className="hidden lg:flex flex-col gap-gutter-md pt-gutter-lg border-t border-white/12">
          <button
            type="button"
            onClick={() => onNavigate('farmer-home')}
            className="w-full inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded border border-white/20 bg-white/5 text-[#f4f0e6] font-label text-label-md hover:border-[#E0A526] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#E0A526]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Main Website</span>
          </button>

          <div className="flex items-center gap-gutter-sm px-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-[#E0A526]/20 border border-[#E0A526]/50 text-[#f4f0e6] flex items-center justify-center font-label text-label-md shrink-0">
              HS
            </div>
            <div className="min-w-0">
              <span className="block font-label text-label-md text-[#f4f0e6] truncate">
                Dr. Harpreet Singh
              </span>
              <span className="block font-label text-label-sm text-[#f4f0e6]/70 truncate">
                District Agri Officer
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Center Canvas */}
      <main className="relative z-10 flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg text-light-on-surface">
        {activeTab === 'outbreak-heatmap' && (
          <>
            {/* Top Bar */}
            <header className="flex flex-wrap items-center justify-between gap-gutter-md text-[#f4f0e6]">
              <div>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  GIS Outbreak &amp; Spread Prediction
                </h1>
                <p className="font-body text-body-md text-[#f4f0e6]/80">
                  Kathua District • Live Field Sync • Wind Vector NE 14 km/h
                </p>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-[#FFDAD6] text-[#410002] font-label text-label-md">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    pest_control
                  </span>
                  <span>Fall Armyworm</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-[#FFEDE3] text-[#4D2600] font-label text-label-md">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    grass
                  </span>
                  <span>Parthenium Weed</span>
                </span>
              </div>
            </header>

            {/* Interactive GPS / GIS Map Canvas */}
            <section
              aria-label="Interactive GIS spread-prediction map"
              className="relative flex-1 min-h-[520px] lg:min-h-[600px] rounded-lg bg-[#0e1410] border border-white/25 shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Transformable Map Viewport */}
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className="relative w-full h-full flex-1 transition-transform duration-200"
              >
                <SafeImage
                  src={STITCH_IMAGES.kathuaBasemap}
                  alt="Satellite GPS map of Kathua agricultural fields and river corridor"
                  fallbackIcon="satellite_alt"
                  fallbackLabel="Kathua District Satellite Layer"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-200 ${
                    mapLayer === 'terrain' ? 'sepia-[0.28] contrast-[0.92] saturate-[0.75]' : ''
                  }`}
                />

                {/* Subtle Cartographic Scrim */}
                <div
                  className={`absolute inset-0 pointer-events-none ${
                    mapLayer === 'terrain'
                      ? 'bg-[#E8ECE6]/35'
                      : 'bg-light-surface opacity-20'
                  }`}
                />

                {/* SVG GIS Vector & Spread Overlay */}
                <svg
                  viewBox="0 0 800 580"
                  preserveAspectRatio="xMidYMid slice"
                  className="relative z-10 w-full h-full min-h-[520px] lg:min-h-[600px] block"
                  role="img"
                  aria-label="Kathua District GIS outbreak map with wind spread vectors"
                >
                  {/* GPS Lat/Lon Grid */}
                  <g
                    stroke={mapLayer === 'terrain' ? '#1B4332' : '#FFFFFF'}
                    strokeOpacity={mapLayer === 'terrain' ? '0.2' : '0.35'}
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  >
                    <line x1="0" y1="145" x2="800" y2="145" />
                    <line x1="0" y1="290" x2="800" y2="290" />
                    <line x1="0" y1="435" x2="800" y2="435" />
                    <line x1="200" y1="0" x2="200" y2="580" />
                    <line x1="400" y1="0" x2="400" y2="580" />
                    <line x1="600" y1="0" x2="600" y2="580" />
                  </g>

                  {/* Village Risk Zones */}
                  <polygon
                    points="150,150 280,130 310,230 190,260"
                    fill="#BA1A1A"
                    fillOpacity="0.24"
                    stroke="#BA1A1A"
                    strokeWidth="2.5"
                  />
                  <polygon
                    points="360,240 510,220 530,340 390,360"
                    fill="#D97706"
                    fillOpacity="0.28"
                    stroke="#D97706"
                    strokeWidth="2.5"
                  />
                  <polygon
                    points="210,360 340,340 360,460 220,470"
                    fill="#1B4332"
                    fillOpacity="0.24"
                    stroke="#D8F3DC"
                    strokeWidth="2.5"
                  />

                  <defs>
                    <marker
                      id="wind-arrow"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 8 5 L 0 9 z" fill="#FFFFFF" />
                    </marker>
                    <marker
                      id="spread-arrow"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 8 5 L 0 9 z" fill="#D97706" />
                    </marker>
                  </defs>

                  {/* Wind Spread Vectors */}
                  <g
                    stroke="#D97706"
                    strokeWidth="3"
                    strokeDasharray="7 5"
                    markerEnd="url(#spread-arrow)"
                  >
                    <line x1="230" y1="195" x2="395" y2="270" />
                    <line x1="445" y1="290" x2="565" y2="355" />
                  </g>

                  <g
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeOpacity="0.9"
                    markerEnd="url(#wind-arrow)"
                  >
                    <line x1="90" y1="110" x2="145" y2="138" />
                    <line x1="590" y1="110" x2="645" y2="138" />
                    <line x1="110" y1="470" x2="165" y2="498" />
                  </g>

                  {/* Clickable Village Nodes */}
                  {villages.map((node) => {
                    const active = node.id === selectedVillage.id;
                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Inspect ${node.name}`}
                        onClick={() => setSelectedVillage(node)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedVillage(node);
                          }
                        }}
                      >
                        {node.ringRadius > 0 && (
                          <circle
                            cx={node.cx}
                            cy={node.cy}
                            r={active ? node.ringRadius + 7 : node.ringRadius}
                            fill={node.fillColor}
                            fillOpacity={active ? 0.42 : 0.28}
                          />
                        )}
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={active ? node.dotRadius + 2 : node.dotRadius}
                          fill={node.fillColor}
                          stroke="#FFFFFF"
                          strokeWidth="3"
                        />
                        <rect
                          x={node.labelX}
                          y={node.labelY}
                          width={node.labelWidth}
                          height={24}
                          rx={12}
                          fill="#FFFFFF"
                          fillOpacity="0.96"
                          stroke={node.strokeColor}
                          strokeWidth={active ? '2.5' : '1.5'}
                        />
                        <text
                          x={node.labelX + node.labelWidth / 2}
                          y={node.labelY + 16}
                          textAnchor="middle"
                          fill="#0F172A"
                          fontFamily="Instrument Sans, sans-serif"
                          fontSize="12"
                          fontWeight="600"
                        >
                          {node.mapLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Top-Left GPS Coordinate & Layer Switcher */}
              <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-gutter-sm">
                <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest border border-light-outline-variant shadow-sm">
                  <span
                    className="material-symbols-outlined text-[16px] text-light-primary"
                    aria-hidden="true"
                  >
                    gps_fixed
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {selectedVillage.latLng}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Map layer"
                  className="inline-flex items-center rounded bg-light-surface-container-lowest border border-light-outline-variant p-0.5 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setMapLayer('satellite')}
                    className={`px-gutter-sm py-0.5 rounded-sm font-label text-label-sm cursor-pointer transition-colors ${
                      mapLayer === 'satellite'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    Satellite
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapLayer('terrain')}
                    className={`px-gutter-sm py-0.5 rounded-sm font-label text-label-sm cursor-pointer transition-colors ${
                      mapLayer === 'terrain'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    Terrain
                  </button>
                </div>
              </div>

              {/* Top-Right GPS Controls */}
              <div className="absolute top-4 right-4 z-20 flex flex-col gap-gutter-sm">
                <div
                  className="w-10 h-10 rounded bg-light-surface-container-lowest border border-light-outline-variant flex flex-col items-center justify-center shadow-sm"
                  title="North"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-light-error"
                    aria-hidden="true"
                  >
                    explore
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface">N</span>
                </div>
                <div className="flex flex-col rounded bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden shadow-sm">
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                    className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low border-b border-light-outline-variant cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">add</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                    className="w-10 h-10 flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low border-b border-light-outline-variant cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">remove</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Center on district GPS"
                    onClick={() => {
                      setZoom(1);
                      setSelectedVillage(villages[0]);
                    }}
                    className="w-10 h-10 flex items-center justify-center text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">my_location</span>
                  </button>
                </div>
              </div>

              {/* Floating GIS Inspector Pill (Bottom-Left) */}
              <div className="absolute bottom-4 left-4 z-20 max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md shadow-sm">
                <div>
                  <span className="block font-title text-title-md text-light-on-surface">
                    {selectedVillage.name}
                  </span>
                  <span className="block font-body text-body-md text-light-on-surface-variant">
                    {selectedVillage.threatSummary}
                  </span>
                </div>
                <span
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md shrink-0 ${
                    selectedVillage.riskLevel === 'high'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : selectedVillage.riskLevel === 'medium'
                        ? 'bg-light-warning-container text-light-on-warning-container'
                        : 'bg-light-primary-container text-light-on-primary-container'
                  }`}
                >
                  {selectedVillage.riskLabel}
                </span>
              </div>

              {/* Bottom-Right GPS Scale Bar */}
              <div className="hidden sm:flex absolute bottom-4 right-4 z-20 px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest border border-light-outline-variant items-center gap-gutter-sm shadow-sm">
                <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                  0
                </span>
                <span
                  className="w-16 h-1.5 border-x-2 border-b-2 border-light-on-surface block"
                  aria-hidden="true"
                />
                <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                  {Math.round(5 / zoom)} km
                </span>
              </div>
            </section>
          </>
        )}

        {activeTab === 'village-alerts' && (
          <div className="flex flex-col gap-gutter-lg">
            <header className="flex flex-wrap items-center justify-between gap-gutter-md text-[#f4f0e6]">
              <div>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Village Outbreak Alerts
                </h1>
                <p className="font-body text-body-md text-[#f4f0e6]/80">
                  Incoming reports from offline-capture farmer leaf scans across Kathua District.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-md bg-black/40 backdrop-blur-md border border-white/20">
                {(['All', 'High', 'Moderate', 'Resolved'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAlertFilter(status)}
                    className={`px-gutter-md py-1.5 rounded font-label text-label-sm cursor-pointer transition-colors ${
                      alertFilter === status
                        ? 'bg-[#E0A526] text-[#0e1410]'
                        : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </header>

            <div className="rounded-lg border border-[#111813]/15 overflow-x-auto bg-[#faf7f0]/94 backdrop-blur-md shadow-lg">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface text-light-on-surface-variant font-label text-label-sm">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Village Cluster</th>
                    <th className="py-3 px-4">Threat</th>
                    <th className="py-3 px-4 text-right">Farms</th>
                    <th className="py-3 px-4">Residue Fate</th>
                    <th className="py-3 px-4">Severity</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-surface-container font-body text-body-md">
                  {filteredAlerts.map((item) => (
                    <tr key={item.id} className="hover:bg-light-surface transition-colors">
                      <td className="py-3 px-4 font-mono text-mono-md tabular-nums">
                        {item.id}
                      </td>
                      <td className="py-3 px-4 font-title text-title-md text-light-on-surface">
                        {item.village}
                        <span className="block font-body text-label-sm text-light-on-surface-variant">
                          {item.reportedAt}
                        </span>
                      </td>
                      <td className="py-3 px-4">{item.threat}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {item.farmsAffected}
                      </td>
                      <td className="py-3 px-4 text-light-on-surface-variant">
                        {item.residueFate}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                            item.severity === 'High'
                              ? 'bg-light-error-container text-light-on-error-container'
                              : item.severity === 'Moderate'
                                ? 'bg-light-warning-container text-light-on-warning-container'
                                : 'bg-light-primary-container text-light-on-primary-container'
                          }`}
                        >
                          {item.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {item.severity !== 'Resolved' ? (
                          <button
                            type="button"
                            onClick={() => onUpdateAlertStatus(item.id, 'Resolved')}
                            className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer hover:bg-light-tertiary"
                          >
                            Mark Resolved
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpdateAlertStatus(item.id, 'Moderate')}
                            className="px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm cursor-pointer hover:bg-light-surface-container-low"
                          >
                            Reopen
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {broadcastLogs.length > 0 && (
              <section className="flex flex-col gap-gutter-sm">
                <h2
                  className="text-xl font-semibold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  Recent Voice &amp; SMS Broadcasts
                </h2>
                <div className="divide-y divide-[#111813]/12 border border-[#111813]/15 rounded-lg bg-[#faf7f0]/94 backdrop-blur-md shadow-lg">
                  {broadcastLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-gutter-md flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-title text-title-md text-light-on-surface">
                          {log.targetCluster}
                        </span>
                        <span className="block font-body text-body-md text-light-on-surface-variant">
                          {log.advisory}
                        </span>
                      </div>
                      <span className="font-mono text-label-sm text-light-primary tabular-nums">
                        {log.recipients} farmers • {log.sentAt}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'residue-supply-chain' && (
          <div className="flex flex-col gap-gutter-lg">
            <header className="text-[#f4f0e6]">
              <h1
                className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                Residue Supply Chain Ledger
              </h1>
              <p className="font-body text-body-md text-[#f4f0e6]/80">
                Live pickup orders synced from the Farmer Quick Market to Kathua biogas, paper mill, and compost hubs.
              </p>
            </header>

            <div className="rounded-lg border border-[#111813]/15 overflow-x-auto bg-[#faf7f0]/94 backdrop-blur-md shadow-lg">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface text-light-on-surface-variant font-label text-label-sm">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Buyer / Input</th>
                    <th className="py-3 px-4">Route Detail</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Est. Value</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Dispatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-surface-container font-body text-body-md">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-light-surface transition-colors">
                      <td className="py-3 px-4 font-mono text-mono-md tabular-nums">
                        {order.id}
                      </td>
                      <td className="py-3 px-4 font-title text-title-md text-light-on-surface">
                        {order.itemName}
                        <span className="block font-body text-label-sm text-light-on-surface-variant">
                          {order.createdAt}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-light-on-surface-variant">{order.plot}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {order.quantityLabel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        ₹{order.estimatedAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                            order.status === 'Collected'
                              ? 'bg-light-primary-container text-light-on-primary-container'
                              : order.status === 'Dispatched'
                                ? 'bg-light-warning-container text-light-on-warning-container'
                                : 'bg-light-surface-container text-light-on-surface'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {order.status !== 'Collected' ? (
                          <button
                            type="button"
                            onClick={() => onAdvanceOrderStatus(order.id)}
                            className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer hover:bg-light-tertiary whitespace-nowrap"
                          >
                            {order.status === 'Confirmed' ? 'Dispatch Loader' : 'Mark Collected'}
                          </button>
                        ) : (
                          <span className="font-label text-label-sm text-light-primary">
                            Complete
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {RESIDUE_BUYERS.map((b) => (
                <div
                  key={b.id}
                  className="p-gutter-lg rounded-md border border-[#111813]/15 bg-[#faf7f0]/94 backdrop-blur-md shadow-lg flex items-start justify-between gap-gutter-md"
                >
                  <div>
                    <h3 className="font-title text-title-md text-light-on-surface">
                      {b.name}
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {b.location} • {b.material}
                    </p>
                    <p className="font-mono text-label-sm text-light-on-surface-variant mt-2 tabular-nums">
                      Capacity: {b.monthlyCapacityTons} t/mo • {b.contactPhone}
                    </p>
                  </div>
                  <span className="font-headline text-title-lg text-light-primary tabular-nums shrink-0">
                    ₹{b.ratePerQtl}/qtl
                  </span>
                </div>
              ))}
            </section>
          </div>
        )}

        {activeTab === 'fpo-directory' && (
          <div className="flex flex-col gap-gutter-lg">
            <header className="text-[#f4f0e6]">
              <h1
                className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                FPO Partner Directory
              </h1>
              <p className="font-body text-body-md text-[#f4f0e6]/80">
                Verified Farmer Producer Organizations coordinating clean baling, storage, and pest advisories.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              {FPO_PARTNERS.map((fpo) => (
                <article
                  key={fpo.id}
                  className="p-gutter-lg rounded-lg border border-[#111813]/15 bg-[#faf7f0]/94 backdrop-blur-md shadow-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-title text-title-lg text-light-on-surface">
                        {fpo.name}
                      </h2>
                      <p className="font-label text-label-md text-light-on-surface-variant">
                        {fpo.block} Block • Lead: {fpo.leadName}
                      </p>
                    </div>
                    <span className="px-gutter-sm py-1 rounded bg-light-primary-container text-light-on-primary-container font-mono text-label-sm tabular-nums shrink-0">
                      {fpo.cleanResidueTons} t clean
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Equipment: {fpo.equipment}
                  </p>
                  <div className="flex items-center justify-between pt-gutter-sm border-t border-light-surface-container font-label text-label-md">
                    <span className="tabular-nums">{fpo.activeFarmers} active farmers</span>
                    <span className="font-mono text-light-primary tabular-nums">
                      {fpo.phone}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Right Panel: Real-time Metrics & Broadcast Village Alert */}
      <aside className="relative z-10 w-full lg:w-[340px] shrink-0 lg:min-h-screen bg-[#0a0f0c]/74 backdrop-blur-md border-t lg:border-t-0 lg:border-l border-white/12 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
        <h2
          className="text-xl font-semibold text-[#f4f0e6]"
          style={{ fontFamily: 'var(--font-editorial-serif)' }}
        >
          District Telemetry
        </h2>

        {/* Real-Time Metrics */}
        <div className="flex flex-col gap-gutter-md">
          {/* Metric 1: Active Outbreaks */}
          <article className="rounded-md bg-light-error-container border border-light-error p-gutter-lg flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-error-container">
                Active Outbreaks
              </span>
              <span
                className="material-symbols-outlined text-[20px] text-light-on-error-container"
                aria-hidden="true"
              >
                crisis_alert
              </span>
            </div>
            <span className="font-display text-display-lg text-light-on-error-container tabular-nums">
              {totalOutbreaks}
            </span>
            <span className="font-body text-body-md text-light-on-error-container">
              {Math.max(11, armywormCount)} Fall Armyworm • {Math.max(7, partheniumCount)} Parthenium
            </span>
          </article>

          {/* Metric 2: Clean Residue Available */}
          <article className="rounded-md bg-light-primary-container border border-light-primary p-gutter-lg flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-primary-container">
                Tons of Clean Residue Available
              </span>
              <span
                className="material-symbols-outlined text-[20px] text-light-on-primary-container"
                aria-hidden="true"
              >
                verified
              </span>
            </div>
            <span className="font-display text-display-lg text-light-on-primary-container tabular-nums">
              {cleanResidueTons} t
            </span>
            <span className="font-body text-body-md text-light-on-primary-container">
              Verified Clean • Ready for Pickup
            </span>
          </article>

          {/* Metric 3: Stubble Burning Prevented */}
          <article className="rounded-md bg-[#faf7f0]/94 border border-[#111813]/15 p-gutter-lg flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Stubble Burning Prevented
              </span>
              <span
                className="material-symbols-outlined text-[20px] text-light-primary"
                aria-hidden="true"
              >
                eco
              </span>
            </div>
            <span className="font-display text-display-lg text-light-primary tabular-nums">
              {burningPreventedTons.toLocaleString('en-IN')} t
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant">
              84% Diverted to Biomass &amp; Compost
            </span>
          </article>
        </div>

        {/* Broadcast Village Alert Action Panel */}
        <section
          aria-label="Broadcast Village Alert"
          className="rounded-md bg-light-warning-container border border-light-secondary p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-[22px] text-light-on-warning-container"
              aria-hidden="true"
            >
              campaign
            </span>
            <h3 className="font-title text-title-lg text-light-on-warning-container">
              Broadcast Village Alert
            </h3>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <label
              htmlFor="target-village"
              className="font-label text-label-md text-light-on-warning-container"
            >
              Target Cluster
            </label>
            <select
              id="target-village"
              value={targetCluster}
              onChange={(e) => {
                setTargetCluster(e.target.value);
                setBroadcastFeedback(null);
              }}
              className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
            >
              <option>Nagri Parole + Barnoti (Wind Corridor)</option>
              <option>Hiranagar Block</option>
              <option>All Kathua High-Risk Villages</option>
            </select>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <label
              htmlFor="alert-advisory"
              className="font-label text-label-md text-light-on-warning-container"
            >
              Voice + SMS Advisory
            </label>
            <select
              id="alert-advisory"
              value={advisory}
              onChange={(e) => {
                setAdvisory(e.target.value);
                setBroadcastFeedback(null);
              }}
              className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md px-gutter-md py-gutter-sm"
            >
              <option>Fall Armyworm Containment + Biogas Routing</option>
              <option>Parthenium Weed Clearing Drive</option>
              <option>Clean Residue Baler Pickup Available</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleBroadcast}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded bg-light-secondary text-light-on-secondary font-label hover:bg-light-warning hover:text-light-on-warning transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              campaign
            </span>
            <span className="text-label-lg">
              {broadcastFeedback || 'Broadcast Village Alert'}
            </span>
          </button>

          {broadcastFeedback && (
            <p className="font-body text-label-sm text-light-on-warning-container text-center">
              Synced to Farmer Home alert banner.
            </p>
          )}
        </section>
      </aside>
    </div>
  );
}
