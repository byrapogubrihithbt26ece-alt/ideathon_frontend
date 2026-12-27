import { FormEvent, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Language, LANGUAGE_OPTIONS } from '../../data/cropData';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ROLE_COPY } from '../../i18n/roleTranslations';
import {
  exportOutbreaksCsv,
  mockArchiveSubsidy,
  mockCreateOutbreak,
  mockCreateSubsidy,
  mockGetOfficerHqData,
  mockListOutbreaksForDistrict,
  mockListSubsidiesForDistrict,
  mockResolveOutbreak,
  mockUpdateOutbreak,
  mockUpdateSubsidy,
  VILLAGE_APPROX_CENTERS,
} from '../../lib/api.mock';
import type {
  ActivityItem,
  Outbreak,
  OutbreakSeverity,
  OutbreakStatus,
  Subsidy,
  SubsidyCategory,
  User,
} from '../../types/roles';
import { EditorialBackdrop } from '../EditorialBackdrop';
import { RoleBottomNav, type RoleNavTab } from './RoleBottomNav';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineSyncBanner,
} from './RoleStateViews';

const OutbreakClusterMap = lazy(() => import('./OutbreakClusterMap'));

type OfficerTab = 'hq' | 'outbreaks' | 'subsidies';

interface OfficerPortalProps {
  user: User;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onAdvisoryPublished?: (advisory: Subsidy) => void;
  onOpenMainSite: () => void;
  onSignOut: () => void;
}

export function OfficerPortal({
  user,
  language,
  onLanguageChange,
  onAdvisoryPublished,
  onOpenMainSite,
  onSignOut,
}: OfficerPortalProps) {
  const copy = ROLE_COPY[language];
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<OfficerTab>('hq');

  const [outbreaks, setOutbreaks] = useState<Outbreak[]>([]);
  const [subsidies, setSubsidies] = useState<Subsidy[]>([]);
  const [hqCounts, setHqCounts] = useState({ active: 0, monitoring: 0, resolved: 0 });
  const [supplyByStatus, setSupplyByStatus] = useState<
    Array<{ name: string; quintals: number }>
  >([]);
  const [supplyByVillage, setSupplyByVillage] = useState<
    Array<{ village: string; clean: number; contaminated: number }>
  >([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedOutbreakId, setSelectedOutbreakId] = useState<string | null>(null);
  const [editingOutbreakId, setEditingOutbreakId] = useState<string | null>(null);
  const [obType, setObType] = useState('Fall Armyworm');
  const [obCrop, setObCrop] = useState('Maize');
  const [obSeverity, setObSeverity] = useState<OutbreakSeverity>('medium');
  const [obStatus, setObStatus] = useState<OutbreakStatus>('active');
  const [obVillage, setObVillage] = useState(
    user.district === 'Samba' ? 'Vijaypur' : 'Nagri Parole',
  );
  const [obNotes, setObNotes] = useState('');
  const [obError, setObError] = useState<string | null>(null);

  const [editingSubsidyId, setEditingSubsidyId] = useState<string | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [subCategory, setSubCategory] = useState<SubsidyCategory>('advisory');
  const [subEligibility, setSubEligibility] = useState('All farmers, buyers & officers');
  const [subDeadline, setSubDeadline] = useState('2027-01-31');
  const [subBlock, setSubBlock] = useState('');
  const [subError, setSubError] = useState<string | null>(null);

  const villageChoices = Object.entries(VILLAGE_APPROX_CENTERS)
    .filter(([, meta]) => meta.district.toLowerCase() === user.district.toLowerCase())
    .map(([name]) => name);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [obList, subList, hq] = await Promise.all([
        mockListOutbreaksForDistrict(user.district),
        mockListSubsidiesForDistrict(user.district),
        mockGetOfficerHqData(user.district),
      ]);
      setOutbreaks(obList);
      setSubsidies(subList);
      setHqCounts(hq.countsByStatus);
      setSupplyByStatus(hq.supplyByStatus);
      setSupplyByVillage(hq.supplyByVillage);
      setActivity(hq.activity);
      if (obList[0]) setSelectedOutbreakId(obList[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [user.district, copy.errorGeneric]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveOutbreak = async (e: FormEvent) => {
    e.preventDefault();
    if (!obType.trim() || !obCrop.trim() || !obVillage.trim()) {
      setObError('Please enter outbreak type, crop, and village or area.');
      return;
    }
    setObError(null);
    try {
      if (editingOutbreakId) {
        await mockUpdateOutbreak({
          id: editingOutbreakId,
          district: user.district,
          type: obType,
          crop: obCrop,
          severity: obSeverity,
          status: obStatus,
          village: obVillage,
          notes: obNotes,
        });
        setToast('Outbreak record updated.');
      } else {
        await mockCreateOutbreak({
          district: user.district,
          reportedBy: user.name,
          type: obType,
          crop: obCrop,
          severity: obSeverity,
          village: obVillage,
          notes: obNotes,
        });
        setToast('New outbreak marked for your district.');
      }
      setEditingOutbreakId(null);
      setObNotes('');
      await loadData();
    } catch (err) {
      setObError(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const handleResolveOutbreak = async (id: string) => {
    try {
      await mockResolveOutbreak(id, user.district);
      setToast('Outbreak marked as resolved.');
      await loadData();
    } catch (err) {
      setToast(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const handleSaveSubsidy = async (e: FormEvent) => {
    e.preventDefault();
    if (!subTitle.trim() || !subDesc.trim() || !subDeadline) {
      setSubError('Complete title, description, and valid-until date.');
      return;
    }
    setSubError(null);
    try {
      if (editingSubsidyId) {
        const updated = await mockUpdateSubsidy({
          id: editingSubsidyId,
          district: user.district,
          title: subTitle,
          description: subDesc,
          category: 'advisory',
          eligibility: subEligibility.trim() || 'All farmers, buyers & officers',
          deadline: subDeadline,
          block: subBlock,
        });
        onAdvisoryPublished?.(updated);
        setToast('Advisory updated (visible to all).');
      } else {
        const created = await mockCreateSubsidy({
          district: user.district,
          postedBy: user.name,
          title: subTitle,
          description: subDesc,
          category: 'advisory',
          eligibility: subEligibility.trim() || 'All farmers, buyers & officers',
          deadline: subDeadline,
          block: subBlock,
        });
        onAdvisoryPublished?.(created);
        setToast('New advisory published — visible to all users.');
      }
      setEditingSubsidyId(null);
      setSubTitle('');
      setSubDesc('');
      setSubCategory('advisory');
      setSubEligibility('All farmers, buyers & officers');
      setSubBlock('');
      await loadData();
    } catch (err) {
      setSubError(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const handleArchiveSubsidy = async (id: string) => {
    try {
      await mockArchiveSubsidy(id, user.district);
      setToast('Advisory archived.');
      await loadData();
    } catch (err) {
      setToast(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const tabs: ReadonlyArray<RoleNavTab<OfficerTab>> = [
    { id: 'hq', label: copy.officerNavHq, icon: 'dashboard' },
    {
      id: 'outbreaks',
      label: copy.officerNavOutbreaks,
      icon: 'crisis_alert',
      badge: hqCounts.active,
    },
    { id: 'subsidies', label: copy.officerNavSubsidies, icon: 'campaign' },
  ];

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col bg-[#0e1410] text-[#f4f0e6] pb-20"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      <EditorialBackdrop imageSrc="/src/assets/images/bg_officer_canopy_1797705123915.jpg" />

      <header className="sticky top-0 z-30 w-full bg-[#0a0c08]/90 backdrop-blur-md border-b border-white/15">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span
              className="block text-base sm:text-lg font-bold text-[#f4f0e6] truncate"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              CropCycle AI · {copy.officerTitle}
            </span>
            <span className="block text-[11px] text-[#e2dfd3]/80 truncate">
              {user.name} · {copy.officerDistrictScope}: {user.district}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-0.5 p-0.5 rounded border border-white/20 bg-black/35">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onLanguageChange(opt.id)}
                  className={`min-h-[34px] px-2 rounded text-xs font-semibold cursor-pointer ${
                    language === opt.id
                      ? 'bg-[#E0A526] text-[#0e1410]'
                      : 'text-[#f4f0e6]/80'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenMainSite}
              className="min-h-[40px] px-3 rounded-md border border-white/25 text-xs font-semibold text-[#f4f0e6] hover:border-[#E0A526] cursor-pointer whitespace-nowrap"
            >
              {copy.mainSiteLink}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[40px] px-3 rounded-md bg-white/10 text-xs font-semibold text-[#f4f0e6] hover:bg-white/20 cursor-pointer whitespace-nowrap"
            >
              {copy.signOut}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 py-6 flex flex-col gap-5">
        <OfflineSyncBanner
          isOnline={isOnline}
          pendingCount={0}
          syncing={false}
          copy={copy}
        />

        {toast && (
          <div
            role="status"
            className="rounded-md bg-[#1B4332] border border-[#52b788]/50 text-[#d8f3dc] px-4 py-3 text-sm font-medium flex items-center justify-between gap-2"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs underline cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        )}

        {activeTab === 'hq' && (
          <section className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1
                  className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  {user.district} District Office HQ
                </h1>
                <p className="text-xs text-[#e2dfd3]/80">
                  Data scoped strictly to your assigned district ({user.district}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => exportOutbreaksCsv(outbreaks, user.district)}
                className="min-h-[48px] px-5 rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#f0b83a] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  download
                </span>
                <span>{copy.officerExportCsv}</span>
              </button>
            </div>

            {loading ? (
              <LoadingView label={copy.loading} />
            ) : error ? (
              <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 sm:gap-5">
                  <article className="rounded-lg bg-[#ffd6d2] text-[#6b110d] p-4 sm:p-5 border border-[#BA1A1A]/30">
                    <span className="block text-xs font-semibold">Active</span>
                    <span className="font-mono text-2xl sm:text-4xl font-bold tabular-nums">
                      {hqCounts.active}
                    </span>
                  </article>
                  <article className="rounded-lg bg-[#fff3cd] text-[#664d03] p-4 sm:p-5 border border-[#D97706]/30">
                    <span className="block text-xs font-semibold">Monitoring</span>
                    <span className="font-mono text-2xl sm:text-4xl font-bold tabular-nums">
                      {hqCounts.monitoring}
                    </span>
                  </article>
                  <article className="rounded-lg bg-[#d8f3dc] text-[#1B4332] p-4 sm:p-5 border border-[#1B4332]/30">
                    <span className="block text-xs font-semibold">Resolved</span>
                    <span className="font-mono text-2xl sm:text-4xl font-bold tabular-nums">
                      {hqCounts.resolved}
                    </span>
                  </article>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <article className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3">
                    <h2 className="text-base font-bold">{copy.officerSupplyChartTitle}</h2>
                    <div className="w-full h-[240px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={supplyByStatus}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#d4d0c5" />
                          <XAxis dataKey="name" stroke="#343f36" />
                          <YAxis stroke="#343f36" />
                          <Tooltip />
                          <Bar dataKey="quintals" radius={[4, 4, 0, 0]}>
                            {supplyByStatus.map((entry) => (
                              <Cell
                                key={entry.name}
                                fill={
                                  /contaminat/i.test(entry.name) ? '#D97706' : '#1B4332'
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </article>

                  <article className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3">
                    <h2 className="text-base font-bold">{copy.officerVillageChartTitle}</h2>
                    {supplyByVillage.length === 0 ? (
                      <EmptyView icon="bar_chart" message="No residue lots in this district yet." />
                    ) : (
                      <div className="w-full h-[240px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={supplyByVillage}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#d4d0c5" />
                            <XAxis dataKey="village" stroke="#343f36" />
                            <YAxis stroke="#343f36" />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="clean" name="Clean" fill="#1B4332" />
                            <Bar dataKey="contaminated" name="Contaminated" fill="#D97706" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </article>
                </div>

                <article className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3">
                  <h2 className="text-base font-bold">{copy.officerRecentActivity}</h2>
                  {activity.length === 0 ? (
                    <EmptyView icon="history" message={copy.emptyGeneric} />
                  ) : (
                    <ul className="divide-y divide-[#111813]/10">
                      {activity.slice(0, 6).map((item) => (
                        <li key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                          <div>
                            <span className="block font-semibold">{item.title}</span>
                            <span className="block text-xs text-[#475249]">{item.detail}</span>
                          </div>
                          <span className="font-mono text-xs text-[#475249] shrink-0">
                            {item.timestamp}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </>
            )}
          </section>
        )}

        {activeTab === 'outbreaks' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h1
                  className="text-2xl font-semibold text-[#f4f0e6]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  {user.district} Outbreak Map
                </h1>
                <span className="text-xs text-[#e2dfd3]/80">Village-level clusters only</span>
              </div>

              <Suspense fallback={<LoadingView label="Loading district map..." />}>
                <OutbreakClusterMap
                  outbreaks={outbreaks}
                  selectedId={selectedOutbreakId}
                  onSelect={(ob) => setSelectedOutbreakId(ob.id)}
                  district={user.district}
                />
              </Suspense>

              {loading ? (
                <LoadingView label={copy.loading} />
              ) : error ? (
                <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
              ) : outbreaks.length === 0 ? (
                <EmptyView icon="verified" message={copy.officerNoOutbreaks} />
              ) : (
                <div className="flex flex-col gap-3">
                  {outbreaks.map((ob) => (
                    <article
                      key={ob.id}
                      className={`rounded-lg bg-[#faf7f0]/95 text-[#111813] border p-4 flex flex-col gap-2 ${
                        ob.id === selectedOutbreakId
                          ? 'border-[#E0A526] ring-2 ring-[#E0A526]'
                          : 'border-[#111813]/15'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-base">
                            {ob.type} · {ob.crop}
                          </h2>
                          <p className="text-xs text-[#475249]">
                            {ob.village}, {ob.district} · Severity: {ob.severity} · Status: {ob.status}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            ob.status === 'resolved'
                              ? 'bg-[#e2e8f0] text-[#334155]'
                              : ob.severity === 'high'
                                ? 'bg-[#ffd6d2] text-[#8c1d18]'
                                : 'bg-[#fff3cd] text-[#664d03]'
                          }`}
                        >
                          {ob.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#343f36]">{ob.notes}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOutbreakId(ob.id);
                            setObType(ob.type);
                            setObCrop(ob.crop);
                            setObSeverity(ob.severity);
                            setObStatus(ob.status);
                            setObVillage(ob.village);
                            setObNotes(ob.notes);
                          }}
                          className="min-h-[44px] px-4 rounded-md border border-[#111813]/25 bg-white text-xs font-semibold cursor-pointer"
                        >
                          {copy.edit}
                        </button>
                        {ob.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => void handleResolveOutbreak(ob.id)}
                            className="min-h-[44px] px-4 rounded-md bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                          >
                            {copy.officerResolve}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => void handleSaveOutbreak(e)}
              className="lg:col-span-5 rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3.5 shadow-xl"
            >
              <h2
                className="text-xl font-semibold"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {editingOutbreakId ? 'Edit Outbreak' : copy.officerMarkOutbreak}
              </h2>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Disease / invasive type</span>
                <input
                  type="text"
                  required
                  value={obType}
                  onChange={(e) => setObType(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Affected crop</span>
                <input
                  type="text"
                  required
                  value={obCrop}
                  onChange={(e) => setObCrop(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Severity</span>
                  <select
                    value={obSeverity}
                    onChange={(e) => setObSeverity(e.target.value as OutbreakSeverity)}
                    className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Village / Area</span>
                  <select
                    value={obVillage}
                    onChange={(e) => setObVillage(e.target.value)}
                    className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                  >
                    {villageChoices.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {editingOutbreakId && (
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Status</span>
                  <select
                    value={obStatus}
                    onChange={(e) => setObStatus(e.target.value as OutbreakStatus)}
                    className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="monitoring">Monitoring</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </label>
              )}

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Notes (village level only)</span>
                <textarea
                  rows={3}
                  value={obNotes}
                  onChange={(e) => setObNotes(e.target.value)}
                  className="px-3 py-2 rounded-md border border-[#111813]/25 bg-white text-sm"
                  placeholder="Observations and containment guidance"
                />
              </label>

              {obError && (
                <p role="alert" className="text-xs font-semibold text-[#8c1d18]">
                  {obError}
                </p>
              )}

              <div className="flex gap-2">
                {editingOutbreakId && (
                  <button
                    type="button"
                    onClick={() => setEditingOutbreakId(null)}
                    className="flex-1 min-h-[48px] rounded-md border border-[#111813]/25 text-sm font-semibold cursor-pointer"
                  >
                    {copy.cancel}
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold hover:bg-[#f0b83a] cursor-pointer"
                >
                  {editingOutbreakId ? copy.save : copy.officerMarkOutbreak}
                </button>
              </div>
            </form>
          </section>
        )}

        {activeTab === 'subsidies' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <h1
                className="text-2xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                Published Advisories ({copy.visibleToAllLabel})
              </h1>

              {loading ? (
                <LoadingView label={copy.loading} />
              ) : error ? (
                <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
              ) : subsidies.length === 0 ? (
                <EmptyView icon="campaign" message={copy.officerNoSubsidies} />
              ) : (
                <div className="flex flex-col gap-3">
                  {subsidies.map((sub) => (
                    <article
                      key={sub.id}
                      className={`rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-2 ${
                        sub.status === 'archived' ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#1B4332]">
                          ADVISORY · {copy.visibleToAllLabel} · {sub.block || sub.district}
                        </span>
                        <span className="text-xs font-mono text-[#475249]">
                          {sub.status === 'archived' ? copy.officerArchived : `Valid until ${sub.deadline}`}
                        </span>
                      </div>
                      <h2 className="text-base font-bold">{sub.title}</h2>
                      <p className="text-sm text-[#343f36]">{sub.description}</p>
                      <p className="text-xs text-[#475249]">
                        Audience: {sub.eligibility} · By {sub.postedBy} ({sub.district})
                      </p>

                      {sub.status !== 'archived' && sub.district === user.district && (
                        <div className="flex gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSubsidyId(sub.id);
                              setSubTitle(sub.title);
                              setSubDesc(sub.description);
                              setSubCategory('advisory');
                              setSubEligibility(sub.eligibility);
                              setSubDeadline(sub.deadline);
                              setSubBlock(sub.block || '');
                            }}
                            className="min-h-[44px] px-4 rounded-md border border-[#111813]/25 bg-white text-xs font-semibold cursor-pointer"
                          >
                            {copy.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleArchiveSubsidy(sub.id)}
                            className="min-h-[44px] px-4 rounded-md border border-[#BA1A1A] text-[#8c1d18] bg-white text-xs font-semibold cursor-pointer"
                          >
                            {copy.officerArchive}
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => void handleSaveSubsidy(e)}
              className="lg:col-span-5 rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3.5 shadow-xl"
            >
              <h2
                className="text-xl font-semibold"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {editingSubsidyId ? 'Edit Advisory' : copy.officerPostSubsidy}
              </h2>
              <p className="text-xs text-[#1B4332] bg-[#e8f6ea]/80 border border-[#1B4332]/20 rounded px-3 py-2">
                Advisories published here are visible to all farmers, buyers, and officers.
              </p>

              <input type="hidden" value={subCategory} />

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Advisory Title</span>
                <input
                  type="text"
                  required
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  placeholder="e.g. Evening Spray Delay Due to High Wind"
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Advisory Message</span>
                <textarea
                  rows={3}
                  required
                  value={subDesc}
                  onChange={(e) => setSubDesc(e.target.value)}
                  placeholder="Clear field guidance for farmers, buyers, and officers"
                  className="px-3 py-2 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Audience</span>
                <input
                  type="text"
                  value={subEligibility}
                  onChange={(e) => setSubEligibility(e.target.value)}
                  placeholder="All farmers, buyers & officers"
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Valid until</span>
                  <input
                    type="date"
                    required
                    value={subDeadline}
                    onChange={(e) => setSubDeadline(e.target.value)}
                    className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Area (optional)</span>
                  <input
                    type="text"
                    value={subBlock}
                    onChange={(e) => setSubBlock(e.target.value)}
                    placeholder="All districts"
                    className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                  />
                </label>
              </div>

              {subError && (
                <p role="alert" className="text-xs font-semibold text-[#8c1d18]">
                  {subError}
                </p>
              )}

              <div className="flex gap-2">
                {editingSubsidyId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSubsidyId(null);
                      setSubTitle('');
                      setSubDesc('');
                      setSubEligibility('All farmers, buyers & officers');
                      setSubBlock('');
                    }}
                    className="flex-1 min-h-[48px] rounded-md border border-[#111813]/25 text-sm font-semibold cursor-pointer"
                  >
                    {copy.cancel}
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold hover:bg-[#f0b83a] cursor-pointer"
                >
                  {editingSubsidyId ? copy.save : copy.officerPostSubsidy}
                </button>
              </div>
            </form>
          </section>
        )}
      </main>

      <RoleBottomNav
        tabs={tabs}
        activeTab={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Officer navigation"
      />
    </div>
  );
}
