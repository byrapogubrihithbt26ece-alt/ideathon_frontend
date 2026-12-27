import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  DiagnosisResult,
  Language,
  LANGUAGE_OPTIONS,
  VillageNode,
} from '../../data/cropData';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ROLE_COPY } from '../../i18n/roleTranslations';
import {
  mockListAlertsForFarmer,
  mockListOffersForFarmer,
  mockListResidueLotsForFarmer,
  mockListSubsidiesForFarmer,
  mockRespondToOffer,
} from '../../lib/api.mock';
import {
  clearSyncedOfflineActions,
  countPendingOfflineActions,
  enqueueOfflineAction,
  getPendingOfflineActions,
  markOfflineActionSynced,
} from '../../lib/offlineQueue';
import type { Offer, Outbreak, ResidueLot, Subsidy, User } from '../../types/roles';
import { isSafeProcessingBuyerType } from '../../types/roles';
import { EditorialBackdrop } from '../EditorialBackdrop';
import { WebScannerPage } from '../WebScannerPage';
import { RoleBottomNav, type RoleNavTab } from './RoleBottomNav';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineSyncBanner,
} from './RoleStateViews';

type FarmerTab = 'scan' | 'residue' | 'offers' | 'alerts';

interface FarmerPortalProps {
  user: User;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  diagnosis: DiagnosisResult;
  scanHistory: DiagnosisResult[];
  villages: VillageNode[];
  onDiagnosisUpdate: (result: DiagnosisResult, isNewScan?: boolean) => void;
  onQueueOfflineScan: (scan: {
    imageBase64: string;
    language: Language;
    lat?: number;
    lng?: number;
    accuracy?: number;
    villageId?: string;
    plotLabel?: string;
  }) => void;
  onOpenMainSite: () => void;
  onSignOut: () => void;
}

export function FarmerPortal({
  user,
  language,
  onLanguageChange,
  diagnosis,
  scanHistory,
  villages,
  onDiagnosisUpdate,
  onQueueOfflineScan,
  onOpenMainSite,
  onSignOut,
}: FarmerPortalProps) {
  const copy = ROLE_COPY[language];
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<FarmerTab>('scan');
  const [lots, setLots] = useState<ResidueLot[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [alerts, setAlerts] = useState<Outbreak[]>([]);
  const [subsidies, setSubsidies] = useState<Subsidy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const [counterOffer, setCounterOffer] = useState<Offer | null>(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNote, setCounterNote] = useState('');
  const [counterError, setCounterError] = useState<string | null>(null);
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextLots, nextOffers, nextAlerts, nextSubsidies] = await Promise.all([
        mockListResidueLotsForFarmer(user.id),
        mockListOffersForFarmer(user.id),
        mockListAlertsForFarmer(user.district, user.village),
        mockListSubsidiesForFarmer(user.district),
      ]);
      setLots(nextLots);
      setOffers(nextOffers);
      setAlerts(nextAlerts);
      setSubsidies(nextSubsidies);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [user.id, user.district, user.village, copy.errorGeneric]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    void countPendingOfflineActions().then(setPendingCount).catch(() => {});
  }, []);

  // Automatically sync queued Dexie actions when the device comes back online
  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;

    const syncNow = async () => {
      try {
        const pending = await getPendingOfflineActions();
        if (pending.length === 0 || cancelled) return;
        setSyncing(true);
        for (const item of pending) {
          if (item.id === undefined) continue;
          const action =
            item.actionType === 'accept_offer'
              ? 'accept'
              : item.actionType === 'decline_offer'
                ? 'decline'
                : 'counter';
          await mockRespondToOffer({
            offerId: item.offerId,
            action,
            counterPricePerQuintal: item.counterPrice,
            counterNote: item.counterNote,
          });
          await markOfflineActionSynced(item.id);
        }
        await clearSyncedOfflineActions();
        if (!cancelled) {
          setPendingCount(0);
          setToast(copy.syncComplete);
          await loadData();
        }
      } catch {
        // Leave unsynced items in IndexedDB for next reconnect
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    void syncNow();
    return () => {
      cancelled = true;
    };
  }, [isOnline, loadData, copy.syncComplete]);

  const handleOfferAction = async (
    offer: Offer,
    action: 'accept' | 'decline',
  ) => {
    setBusyOfferId(offer.id);
    setToast(null);
    const nextStatus = action === 'accept' ? 'accepted' : 'declined';

    try {
      if (!isOnline) {
        await enqueueOfflineAction({
          actionType: action === 'accept' ? 'accept_offer' : 'decline_offer',
          offerId: offer.id,
          lotId: offer.lotId,
        });
        setPendingCount(await countPendingOfflineActions());
        setOffers((prev) =>
          prev.map((o) => (o.id === offer.id ? { ...o, status: nextStatus } : o)),
        );
        setToast(copy.farmerActionQueuedOffline);
        return;
      }

      const updated = await mockRespondToOffer({ offerId: offer.id, action });
      setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setToast(`Offer ${nextStatus} for ${offer.buyerName}.`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : copy.errorGeneric);
    } finally {
      setBusyOfferId(null);
    }
  };

  const handleCounterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!counterOffer) return;
    const price = Number(counterPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setCounterError('Enter a valid price greater than 0.');
      return;
    }

    setBusyOfferId(counterOffer.id);
    setCounterError(null);
    try {
      if (!isOnline) {
        await enqueueOfflineAction({
          actionType: 'counter_offer',
          offerId: counterOffer.id,
          lotId: counterOffer.lotId,
          counterPrice: price,
          counterNote: counterNote.trim() || undefined,
        });
        setPendingCount(await countPendingOfflineActions());
        setOffers((prev) =>
          prev.map((o) =>
            o.id === counterOffer.id
              ? {
                  ...o,
                  status: 'countered',
                  counterPricePerQuintal: price,
                  counterNote: counterNote.trim() || undefined,
                }
              : o,
          ),
        );
        setToast(copy.farmerActionQueuedOffline);
        setCounterOffer(null);
        return;
      }

      const updated = await mockRespondToOffer({
        offerId: counterOffer.id,
        action: 'counter',
        counterPricePerQuintal: price,
        counterNote: counterNote.trim() || undefined,
      });
      setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setToast(`Counter offer of ₹${price}/qtl sent to ${counterOffer.buyerName}.`);
      setCounterOffer(null);
    } catch (err) {
      setCounterError(err instanceof Error ? err.message : copy.errorGeneric);
    } finally {
      setBusyOfferId(null);
    }
  };

  const pendingOfferCount = offers.filter((o) => o.status === 'pending').length;

  const tabs: ReadonlyArray<RoleNavTab<FarmerTab>> = [
    { id: 'scan', label: copy.farmerNavScan, icon: 'photo_camera' },
    { id: 'residue', label: copy.farmerNavResidue, icon: 'grass' },
    {
      id: 'offers',
      label: copy.farmerNavOffers,
      icon: 'payments',
      badge: pendingOfferCount,
    },
    {
      id: 'alerts',
      label: copy.farmerNavAlerts,
      icon: 'campaign',
      badge: alerts.filter((a) => a.status === 'active').length,
    },
  ];

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col bg-[#0e1410] text-[#f4f0e6] pb-20"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      <EditorialBackdrop imageSrc="/src/assets/images/hero_wheat_golden_hour_1797703631676.jpg" />

      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 w-full bg-[#0a0c08]/90 backdrop-blur-md border-b border-white/15">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span
              className="block text-base sm:text-lg font-bold text-[#f4f0e6] truncate"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              CropCycle AI
              <span className="hidden sm:inline"> · {copy.farmerTitle}</span>
            </span>
            <span className="block text-[11px] text-[#e2dfd3]/80 truncate">
              {user.name} · {user.village}, {user.district}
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

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 py-5 flex flex-col gap-5">
        <OfflineSyncBanner
          isOnline={isOnline}
          pendingCount={pendingCount}
          syncing={syncing}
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
              aria-label="Dismiss notification"
              className="text-xs underline cursor-pointer"
            >
              {copy.close}
            </button>
          </div>
        )}

        {activeTab === 'scan' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1
                  className="text-2xl font-semibold text-[#111813]"
                  style={{ fontFamily: 'var(--font-editorial-serif)' }}
                >
                  {user.name}
                </h1>
                <p className="text-sm text-[#475249]">
                  {lots.length} residue lots · {pendingOfferCount} pending offers · {user.village}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('farmer-embedded-scanner');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[48px] px-5 rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#f0b83a] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  photo_camera
                </span>
                <span>{copy.farmerScanCta}</span>
              </button>
            </div>

            <div id="farmer-embedded-scanner" className="rounded-lg overflow-hidden border border-white/15">
              <WebScannerPage
                language={language}
                onLanguageChange={onLanguageChange}
                diagnosis={diagnosis}
                scanHistory={scanHistory}
                villages={villages}
                isOnline={isOnline}
                onQueueOfflineScan={onQueueOfflineScan}
                onDiagnosisUpdate={onDiagnosisUpdate}
                onRouteToBuyer={() => setActiveTab('offers')}
                onNavigate={(page) => {
                  if (page === 'market') setActiveTab('offers');
                  else if (page === 'map') setActiveTab('alerts');
                  else onOpenMainSite();
                }}
              />
            </div>
          </div>
        )}

        {activeTab === 'residue' && (
          <section className="flex flex-col gap-4">
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {copy.farmerMyResidueTitle}
            </h1>

            {loading ? (
              <LoadingView label={copy.loading} />
            ) : error ? (
              <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
            ) : lots.length === 0 ? (
              <EmptyView icon="grass" message={copy.farmerNoLots} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lots.map((lot) => {
                  const contaminated = lot.status === 'contaminated';
                  return (
                    <article
                      key={lot.id}
                      className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-semibold text-[#111813]">
                            {lot.crop}
                          </h2>
                          <p className="text-xs text-[#475249]">
                            {lot.village}, {lot.district}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            contaminated
                              ? 'bg-[#ffd6d2] text-[#8c1d18]'
                              : 'bg-[#d8f3dc] text-[#1B4332]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            {contaminated ? 'warning' : 'verified'}
                          </span>
                          <span>{contaminated ? copy.contaminatedBadge : copy.cleanBadge}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[#111813]/10">
                        <div>
                          <span className="block text-xs text-[#475249]">Quantity</span>
                          <span className="font-mono font-bold text-base tabular-nums">
                            {lot.quantityQuintals} qtl
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-[#475249]">Available</span>
                          <span className="font-mono text-sm tabular-nums">
                            {lot.availableFrom}
                          </span>
                        </div>
                      </div>

                      {contaminated && (
                        <p className="text-xs font-medium text-[#8c1d18] bg-[#fff2f0] border border-[#BA1A1A]/20 rounded px-3 py-2">
                          {copy.safeProcessingOnly}
                        </p>
                      )}
                      {lot.notes && <p className="text-xs text-[#343f36]">{lot.notes}</p>}

                      <button
                        type="button"
                        onClick={() => setActiveTab('offers')}
                        className="mt-auto min-h-[48px] rounded-md border border-[#1B4332] bg-[#e8f6ea] text-[#1B4332] text-sm font-semibold hover:bg-[#1B4332] hover:text-white transition-colors cursor-pointer"
                      >
                        View Offers ({offers.filter((o) => o.lotId === lot.id).length})
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'offers' && (
          <section className="flex flex-col gap-5">
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {copy.farmerOffersTitle}
            </h1>

            {loading ? (
              <LoadingView label={copy.loading} />
            ) : error ? (
              <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
            ) : lots.length === 0 ? (
              <EmptyView icon="payments" message={copy.farmerNoOffers} />
            ) : (
              lots.map((lot) => {
                const contaminated = lot.status === 'contaminated';
                const lotOffers = offers.filter(
                  (o) =>
                    o.lotId === lot.id &&
                    (!contaminated || isSafeProcessingBuyerType(o.buyerType)),
                );
                return (
                  <div key={lot.id} className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/15">
                      <h2 className="text-lg font-semibold text-[#f4f0e6]">
                        {lot.crop} · {lot.quantityQuintals} qtl · {lot.village}
                      </h2>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          contaminated
                            ? 'bg-[#ffd6d2] text-[#8c1d18]'
                            : 'bg-[#d8f3dc] text-[#1B4332]'
                        }`}
                      >
                        {contaminated ? copy.contaminatedBadge : copy.cleanBadge}
                      </span>
                    </div>

                    {contaminated && (
                      <p className="text-xs text-[#f8e7b8] bg-[#3a2807]/90 border border-[#E0A526]/50 rounded px-3 py-2">
                        {copy.safeProcessingOnly}
                      </p>
                    )}

                    {lotOffers.length === 0 ? (
                      <EmptyView icon="payments" message={copy.farmerNoOffers} />
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {lotOffers.map((offer) => {
                          const resolved =
                            offer.status === 'accepted' || offer.status === 'declined';
                          return (
                            <article
                              key={offer.id}
                              className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3 shadow-lg"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="text-base font-bold text-[#111813]">
                                    {offer.buyerName}
                                  </h3>
                                  <span className="text-xs text-[#475249]">
                                    {isSafeProcessingBuyerType(offer.buyerType)
                                      ? 'Safe Processing (Compost / Biogas)'
                                      : 'Clean Straw Buyer'}
                                  </span>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                    offer.status === 'accepted'
                                      ? 'bg-[#d8f3dc] text-[#1B4332]'
                                      : offer.status === 'declined'
                                        ? 'bg-[#ffd6d2] text-[#8c1d18]'
                                        : offer.status === 'countered'
                                          ? 'bg-[#fff3cd] text-[#664d03]'
                                          : 'bg-[#e2e8f0] text-[#1e293b]'
                                  }`}
                                >
                                  {offer.status}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-[#111813]/10">
                                <div>
                                  <span className="block text-[#475249]">
                                    {copy.farmerPriceLabel}
                                  </span>
                                  <span className="font-mono font-bold text-sm tabular-nums">
                                    ₹{offer.counterPricePerQuintal ?? offer.pricePerQuintal}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[#475249]">
                                    {copy.farmerPickupLabel}
                                  </span>
                                  <span className="font-mono tabular-nums">{offer.pickupDate}</span>
                                </div>
                                <div>
                                  <span className="block text-[#475249]">
                                    {copy.farmerDistanceLabel}
                                  </span>
                                  <span className="font-mono tabular-nums">
                                    {offer.distanceKm} km
                                  </span>
                                </div>
                              </div>

                              {offer.message && (
                                <p className="text-xs text-[#343f36] italic">“{offer.message}”</p>
                              )}

                              {!resolved && (
                                <div className="grid grid-cols-3 gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={busyOfferId === offer.id}
                                    onClick={() => void handleOfferAction(offer, 'accept')}
                                    className="min-h-[48px] rounded-md bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143526] disabled:opacity-60 cursor-pointer"
                                  >
                                    {copy.farmerAccept}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyOfferId === offer.id}
                                    onClick={() => void handleOfferAction(offer, 'decline')}
                                    className="min-h-[48px] rounded-md border border-[#BA1A1A] text-[#8c1d18] bg-white text-xs font-semibold hover:bg-[#ffd6d2] disabled:opacity-60 cursor-pointer"
                                  >
                                    {copy.farmerDecline}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyOfferId === offer.id}
                                    onClick={() => {
                                      setCounterOffer(offer);
                                      setCounterPrice(
                                        String(
                                          offer.counterPricePerQuintal ??
                                            offer.pricePerQuintal + 20,
                                        ),
                                      );
                                      setCounterNote('');
                                      setCounterError(null);
                                    }}
                                    className="min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-xs font-semibold hover:bg-[#f0b83a] disabled:opacity-60 cursor-pointer"
                                  >
                                    {copy.farmerCounter}
                                  </button>
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {activeTab === 'alerts' && (
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-3">
              <h1
                className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {copy.farmerAlertsTitle}
              </h1>
              {loading ? (
                <LoadingView label={copy.loading} />
              ) : error ? (
                <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
              ) : alerts.length === 0 ? (
                <EmptyView icon="verified" message={copy.farmerNoAlerts} />
              ) : (
                <div className="flex flex-col gap-3">
                  {alerts.map((alert) => (
                    <article
                      key={alert.id}
                      className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-4 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-base">
                          {alert.type} · {alert.crop}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            alert.severity === 'high'
                              ? 'bg-[#ffd6d2] text-[#8c1d18]'
                              : alert.severity === 'medium'
                                ? 'bg-[#fff3cd] text-[#664d03]'
                                : 'bg-[#d8f3dc] text-[#1B4332]'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-xs text-[#475249]">
                        {alert.village}, {alert.district} · Status: {alert.status}
                      </p>
                      <p className="text-sm text-[#343f36]">{alert.notes}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2
                className="text-2xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {copy.farmerSubsidiesTitle}
              </h2>
              {loading ? (
                <LoadingView label={copy.loading} />
              ) : subsidies.length === 0 ? (
                <EmptyView icon="campaign" message={copy.farmerNoSubsidies} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {subsidies.map((sub) => (
                    <article
                      key={sub.id}
                      className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#1B4332]">
                          ADVISORY · {copy.visibleToAllLabel}
                        </span>
                        <span className="font-mono text-xs text-[#475249]">
                          Valid until {sub.deadline}
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{sub.title}</h3>
                      <p className="text-sm text-[#343f36]">{sub.description}</p>
                      <p className="text-xs text-[#475249] pt-2 border-t border-[#111813]/10">
                        Audience: {sub.eligibility} · By {sub.postedBy} ({sub.district})
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Accessible Counter Offer Modal */}
      {counterOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="counter-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={(e) => void handleCounterSubmit(e)}
            className="w-full max-w-sm rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-6 flex flex-col gap-4"
          >
            <h2
              id="counter-modal-title"
              className="text-xl font-semibold"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {copy.farmerCounterTitle}
            </h2>
            <p className="text-xs text-[#475249]">
              {counterOffer.buyerName} offered ₹{counterOffer.pricePerQuintal}/qtl
            </p>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#343f36]">
              <span>Counter price (₹ / quintal)</span>
              <input
                type="number"
                min={1}
                step={5}
                required
                value={counterPrice}
                onChange={(e) => setCounterPrice(e.target.value)}
                className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-base font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#343f36]">
              <span>Note (optional)</span>
              <textarea
                rows={2}
                value={counterNote}
                onChange={(e) => setCounterNote(e.target.value)}
                className="px-3 py-2 rounded-md border border-[#111813]/25 bg-white text-sm"
                placeholder="Dry straw packed in bales"
              />
            </label>
            {counterError && (
              <p role="alert" className="text-xs font-semibold text-[#8c1d18]">
                {counterError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCounterOffer(null)}
                className="flex-1 min-h-[48px] rounded-md border border-[#111813]/25 text-sm font-semibold cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold cursor-pointer"
              >
                {copy.farmerCounterSubmit}
              </button>
            </div>
          </form>
        </div>
      )}

      <RoleBottomNav
        tabs={tabs}
        activeTab={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Farmer navigation"
      />
    </div>
  );
}
