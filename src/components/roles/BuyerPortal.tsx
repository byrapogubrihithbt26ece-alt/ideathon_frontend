import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Language, LANGUAGE_OPTIONS } from '../../data/cropData';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { ROLE_COPY } from '../../i18n/roleTranslations';
import {
  mockBuyerRespondToCounter,
  mockListMarketplaceLots,
  mockListOffersForBuyer,
  mockListPublishedAdvisories,
  mockSubmitBuyerOffer,
  mockUpdateBuyerProfile,
} from '../../lib/api.mock';
import { validateBuyerOfferInput } from '../../lib/roleRules';
import {
  getBuyerTypeLabel,
  isSafeProcessingBuyerType,
  type BuyerBusinessType,
  type Offer,
  type ResidueLot,
  type Subsidy,
  type User,
} from '../../types/roles';
import { EditorialBackdrop } from '../EditorialBackdrop';
import { RoleBottomNav, type RoleNavTab } from './RoleBottomNav';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  OfflineSyncBanner,
} from './RoleStateViews';

type BuyerTab = 'market' | 'offers' | 'profile';

const BUYER_TYPE_OPTIONS: BuyerBusinessType[] = [
  'compost_biogas',
  'biomass_plant',
  'paper_mill',
  'mushroom_grower',
  'cattle_feed',
];

interface BuyerPortalProps {
  user: User;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onUserUpdated: (user: User) => void;
  onOpenMainSite: () => void;
  onSignOut: () => void;
}

export function BuyerPortal({
  user,
  language,
  onLanguageChange,
  onUserUpdated,
  onOpenMainSite,
  onSignOut,
}: BuyerPortalProps) {
  const copy = ROLE_COPY[language];
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<BuyerTab>('market');

  const [lots, setLots] = useState<ResidueLot[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [advisories, setAdvisories] = useState<Subsidy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [cropFilter, setCropFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'clean' | 'contaminated'>('all');
  const [minQty, setMinQty] = useState('');
  const [maxDistance, setMaxDistance] = useState('');

  // Pitch a Price modal
  const [pitchLot, setPitchLot] = useState<ResidueLot | null>(null);
  const [pitchPrice, setPitchPrice] = useState('');
  const [pitchQty, setPitchQty] = useState('');
  const [pitchDate, setPitchDate] = useState('2026-12-30');
  const [pitchMsg, setPitchMsg] = useState('');
  const [pitchError, setPitchError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Respond to Counter modal
  const [counterOffer, setCounterOffer] = useState<Offer | null>(null);
  const [revisedPrice, setRevisedPrice] = useState('');

  // Buyer profile form
  const [businessName, setBusinessName] = useState(user.businessName || user.name);
  const [businessType, setBusinessType] = useState<BuyerBusinessType>(
    user.businessType || 'paper_mill',
  );
  const [serviceRadius, setServiceRadius] = useState(String(user.serviceRadiusKm ?? 40));

  const isSafeProcessing = isSafeProcessingBuyerType(user.businessType);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextLots, nextOffers, nextAdvisories] = await Promise.all([
        mockListMarketplaceLots(user),
        mockListOffersForBuyer(user.id),
        mockListPublishedAdvisories(),
      ]);
      setLots(nextLots);
      setOffers(nextOffers);
      setAdvisories(nextAdvisories);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [user, copy.errorGeneric]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const cropChoices = useMemo(
    () => Array.from(new Set(lots.map((l) => l.crop))),
    [lots],
  );

  const filteredLots = useMemo(() => {
    const minQ = Number(minQty) || 0;
    const maxD = Number(maxDistance) || Number.POSITIVE_INFINITY;
    return lots.filter((lot) => {
      if (cropFilter !== 'all' && lot.crop !== cropFilter) return false;
      if (statusFilter !== 'all' && lot.status !== statusFilter) return false;
      if (lot.quantityQuintals < minQ) return false;
      if (lot.distanceKm > maxD) return false;
      return true;
    });
  }, [lots, cropFilter, statusFilter, minQty, maxDistance]);

  const handlePitchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pitchLot) return;
    const price = Number(pitchPrice);
    const qty = Number(pitchQty);
    const err = validateBuyerOfferInput({
      pricePerQuintal: price,
      quantityQuintals: qty,
      maxQuantityQuintals: pitchLot.quantityQuintals,
      pickupDate: pitchDate,
    });
    if (err) {
      setPitchError(err);
      return;
    }

    setSubmitting(true);
    setPitchError(null);
    try {
      const created = await mockSubmitBuyerOffer({
        buyer: user,
        lotId: pitchLot.id,
        pricePerQuintal: price,
        quantityQuintals: qty,
        pickupDate: pitchDate,
        message: pitchMsg,
      });
      setOffers((prev) => [created, ...prev]);
      setToast(`Offer of ₹${price}/qtl submitted for ${pitchLot.crop} (${pitchLot.village}).`);
      setPitchLot(null);
    } catch (e2) {
      setPitchError(e2 instanceof Error ? e2.message : copy.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespondCounter = async (
    offer: Offer,
    decision: 'accept' | 'decline' | 'revise',
  ) => {
    const revised = Number(revisedPrice);
    if (decision === 'revise' && (!Number.isFinite(revised) || revised <= 0)) {
      return;
    }
    try {
      const updated = await mockBuyerRespondToCounter({
        offerId: offer.id,
        decision,
        revisedPricePerQuintal: decision === 'revise' ? revised : undefined,
      });
      setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setToast(`Counter offer response saved (${updated.status}).`);
      setCounterOffer(null);
    } catch (err) {
      setToast(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const radius = Math.max(5, Number(serviceRadius) || 40);
    try {
      const updated = await mockUpdateBuyerProfile({
        buyerId: user.id,
        businessName: businessName.trim() || user.name,
        businessType,
        serviceRadiusKm: radius,
      });
      onUserUpdated(updated);
      setToast(copy.buyerProfileSaved);
    } catch (err) {
      setToast(err instanceof Error ? err.message : copy.errorGeneric);
    }
  };

  const counteredCount = offers.filter((o) => o.status === 'countered').length;

  const tabs: ReadonlyArray<RoleNavTab<BuyerTab>> = [
    { id: 'market', label: copy.buyerNavMarket, icon: 'storefront' },
    {
      id: 'offers',
      label: copy.buyerNavOffers,
      icon: 'receipt_long',
      badge: counteredCount,
    },
    { id: 'profile', label: copy.buyerNavProfile, icon: 'business' },
  ];

  return (
    <div
      className="relative min-h-[100svh] w-full flex flex-col bg-[#0e1410] text-[#f4f0e6] pb-20"
      style={{ fontFamily: 'var(--font-editorial-sans)' }}
    >
      <EditorialBackdrop imageSrc="/src/assets/images/bg_market_harvest_1797705123977.jpg" />

      <header className="sticky top-0 z-30 w-full bg-[#0a0c08]/90 backdrop-blur-md border-b border-white/15">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span
              className="block text-base sm:text-lg font-bold text-[#f4f0e6] truncate"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              CropCycle AI · {copy.buyerTitle}
            </span>
            <span className="block text-[11px] text-[#e2dfd3]/80 truncate">
              {user.businessName || user.name} ·{' '}
              {isSafeProcessing ? 'Safe Processing' : 'Clean Only'}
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

        {activeTab === 'market' && (
          <section className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h1
                className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                Residue Marketplace
              </h1>
              {!isSafeProcessing && (
                <p className="text-xs font-medium text-[#5c3d00] bg-[#fff8e6] border border-[#D97706]/50 rounded-md px-3.5 py-2.5">
                  {copy.buyerContaminatedHiddenNote}
                </p>
              )}
            </div>

            {/* Filters */}
            <div className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Crop</span>
                <select
                  value={cropFilter}
                  onChange={(e) => setCropFilter(e.target.value)}
                  className="min-h-[44px] px-2.5 rounded-md border border-[#111813]/25 bg-white text-sm"
                >
                  <option value="all">All crops</option>
                  {cropChoices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Status</span>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | 'clean' | 'contaminated')
                  }
                  className="min-h-[44px] px-2.5 rounded-md border border-[#111813]/25 bg-white text-sm"
                >
                  <option value="all">All allowed</option>
                  <option value="clean">{copy.cleanBadge}</option>
                  {isSafeProcessing && (
                    <option value="contaminated">{copy.contaminatedBadge}</option>
                  )}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Min quantity (qtl)</span>
                <input
                  type="number"
                  min={0}
                  value={minQty}
                  onChange={(e) => setMinQty(e.target.value)}
                  placeholder="0"
                  className="min-h-[44px] px-2.5 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Max distance (km)</span>
                <input
                  type="number"
                  min={0}
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(e.target.value)}
                  placeholder="Any"
                  className="min-h-[44px] px-2.5 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>
            </div>

            {loading ? (
              <LoadingView label={copy.loading} />
            ) : error ? (
              <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
            ) : filteredLots.length === 0 ? (
              <EmptyView icon="storefront" message={copy.buyerNoLots} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredLots.map((lot) => {
                  const contaminated = lot.status === 'contaminated';
                  return (
                    <article
                      key={lot.id}
                      className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-3 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-bold">{lot.crop}</h2>
                          <p className="text-xs text-[#475249]">
                            {lot.village}, {lot.district} · {lot.distanceKm} km
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            contaminated
                              ? 'bg-[#ffd6d2] text-[#8c1d18]'
                              : 'bg-[#d8f3dc] text-[#1B4332]'
                          }`}
                        >
                          {contaminated ? copy.contaminatedBadge : copy.cleanBadge}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-sm pt-2 border-t border-[#111813]/10">
                        <div>
                          <span className="block text-xs text-[#475249]">Quantity</span>
                          <span className="font-mono font-bold">{lot.quantityQuintals} qtl</span>
                        </div>
                        <div>
                          <span className="block text-xs text-[#475249]">Available</span>
                          <span className="font-mono text-xs">{lot.availableFrom}</span>
                        </div>
                      </div>

                      {lot.notes && <p className="text-xs text-[#343f36]">{lot.notes}</p>}

                      <button
                        type="button"
                        onClick={() => {
                          setPitchLot(lot);
                          setPitchPrice(contaminated ? '310' : '400');
                          setPitchQty(String(lot.quantityQuintals));
                          setPitchDate(lot.availableFrom);
                          setPitchMsg('');
                          setPitchError(null);
                        }}
                        className="mt-auto min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm hover:bg-[#f0b83a] cursor-pointer"
                      >
                        {copy.buyerPitchPrice}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col gap-3 pt-4 border-t border-white/15">
              <h2
                className="text-xl sm:text-2xl font-semibold text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {copy.buyerAdvisoriesTitle}
              </h2>
              {advisories.length === 0 ? (
                <EmptyView icon="campaign" message={copy.buyerNoAdvisories} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {advisories.map((adv) => (
                    <article
                      key={adv.id}
                      className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-5 flex flex-col gap-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#1B4332]">
                          ADVISORY · {copy.visibleToAllLabel}
                        </span>
                        <span className="font-mono text-xs text-[#475249]">
                          Valid until {adv.deadline}
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{adv.title}</h3>
                      <p className="text-sm text-[#343f36]">{adv.description}</p>
                      <p className="text-xs text-[#475249] pt-2 border-t border-[#111813]/10">
                        Audience: {adv.eligibility} · By {adv.postedBy} ({adv.district})
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'offers' && (
          <section className="flex flex-col gap-4">
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#f4f0e6]"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              My Offers
            </h1>

            {loading ? (
              <LoadingView label={copy.loading} />
            ) : error ? (
              <ErrorView message={error} retryLabel={copy.retry} onRetry={() => void loadData()} />
            ) : offers.length === 0 ? (
              <EmptyView icon="receipt_long" message={copy.buyerNoOffers} />
            ) : (
              <div className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 overflow-x-auto shadow-lg">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-[#ece7da] text-xs font-semibold text-[#343f36] border-b border-[#111813]/15">
                      <th className="py-3 px-4">Lot ID</th>
                      <th className="py-3 px-4">Qty</th>
                      <th className="py-3 px-4">Price / qtl</th>
                      <th className="py-3 px-4">Pickup</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111813]/10 text-sm">
                    {offers.map((offer) => (
                      <tr key={offer.id}>
                        <td className="py-3 px-4 font-mono text-xs">{offer.lotId}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {offer.quantityQuintals} qtl
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          ₹{offer.pricePerQuintal}
                          {offer.status === 'countered' && offer.counterPricePerQuintal && (
                            <span className="block text-xs font-semibold text-[#9a3412]">
                              Counter: ₹{offer.counterPricePerQuintal}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs">{offer.pickupDate}</td>
                        <td className="py-3 px-4">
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
                        </td>
                        <td className="py-3 px-4 text-right">
                          {offer.status === 'countered' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCounterOffer(offer);
                                setRevisedPrice(
                                  String(offer.counterPricePerQuintal ?? offer.pricePerQuintal),
                                );
                              }}
                              className="min-h-[40px] px-3 rounded-md bg-[#E0A526] text-[#0e1410] text-xs font-semibold cursor-pointer"
                            >
                              {copy.buyerRespondCounter}
                            </button>
                          ) : (
                            <span className="text-xs text-[#556158]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="max-w-lg w-full mx-auto">
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="rounded-lg bg-[#faf7f0]/95 text-[#111813] border border-[#111813]/15 p-6 flex flex-col gap-4 shadow-xl"
            >
              <h1
                className="text-2xl font-semibold"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {copy.buyerProfileTitle}
              </h1>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Business name</span>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Buyer type</span>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as BuyerBusinessType)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
                >
                  {BUYER_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {getBuyerTypeLabel(t)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Service radius (km)</span>
                <input
                  type="number"
                  min={5}
                  max={250}
                  required
                  value={serviceRadius}
                  onChange={(e) => setServiceRadius(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm font-mono"
                />
              </label>

              <p className="text-xs text-[#475249] bg-[#ece7da] rounded px-3 py-2">
                {businessType === 'compost_biogas'
                  ? 'Safe processing enabled: you can view and bid on both Clean and Contaminated lots.'
                  : 'Clean-only profile: Contaminated lots are hidden from your marketplace.'}
              </p>

              <button
                type="submit"
                className="min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] font-semibold text-sm hover:bg-[#f0b83a] cursor-pointer"
              >
                {copy.save}
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Pitch a Price Modal */}
      {pitchLot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pitch-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={(e) => void handlePitchSubmit(e)}
            className="w-full max-w-md rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-6 flex flex-col gap-4"
          >
            <h2
              id="pitch-modal-title"
              className="text-xl font-semibold"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {copy.buyerPitchPrice} · {pitchLot.crop}
            </h2>
            <p className="text-xs text-[#475249]">
              {pitchLot.village} · Available: {pitchLot.quantityQuintals} qtl
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Price / quintal (₹)</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={pitchPrice}
                  onChange={(e) => setPitchPrice(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white font-mono text-sm"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>Quantity (qtl)</span>
                <input
                  type="number"
                  min={1}
                  max={pitchLot.quantityQuintals}
                  required
                  value={pitchQty}
                  onChange={(e) => setPitchQty(e.target.value)}
                  className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white font-mono text-sm"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span>Pickup date</span>
              <input
                type="date"
                required
                value={pitchDate}
                onChange={(e) => setPitchDate(e.target.value)}
                className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white text-sm"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span>Message (optional)</span>
              <textarea
                rows={2}
                value={pitchMsg}
                onChange={(e) => setPitchMsg(e.target.value)}
                placeholder="Loader details or moisture terms"
                className="px-3 py-2 rounded-md border border-[#111813]/25 bg-white text-sm"
              />
            </label>

            {pitchError && (
              <p role="alert" className="text-xs font-semibold text-[#8c1d18]">
                {pitchError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPitchLot(null)}
                className="flex-1 min-h-[48px] rounded-md border border-[#111813]/25 text-sm font-semibold cursor-pointer"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : copy.buyerPitchPrice}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Respond to Counter Modal */}
      {counterOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="respond-counter-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-lg bg-[#faf7f0] text-[#111813] border border-[#111813]/20 shadow-2xl p-6 flex flex-col gap-4">
            <h2
              id="respond-counter-title"
              className="text-xl font-semibold"
              style={{ fontFamily: 'var(--font-editorial-serif)' }}
            >
              {copy.buyerRespondCounter}
            </h2>
            <p className="text-sm text-[#343f36]">
              Farmer countered at{' '}
              <strong>₹{counterOffer.counterPricePerQuintal}/qtl</strong>
              {counterOffer.counterNote ? ` — “${counterOffer.counterNote}”` : ''}
            </p>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              <span>Or revise your price (₹ / qtl)</span>
              <input
                type="number"
                min={1}
                value={revisedPrice}
                onChange={(e) => setRevisedPrice(e.target.value)}
                className="min-h-[48px] px-3 rounded-md border border-[#111813]/25 bg-white font-mono text-sm"
              />
            </label>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleRespondCounter(counterOffer, 'accept')}
                className="min-h-[48px] rounded-md bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
              >
                {copy.buyerAcceptCounter} (₹{counterOffer.counterPricePerQuintal}/qtl)
              </button>
              <button
                type="button"
                onClick={() => void handleRespondCounter(counterOffer, 'revise')}
                className="min-h-[48px] rounded-md bg-[#E0A526] text-[#0e1410] text-sm font-semibold cursor-pointer"
              >
                Send Revised Price
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleRespondCounter(counterOffer, 'decline')}
                  className="flex-1 min-h-[44px] rounded-md border border-[#BA1A1A] text-[#8c1d18] text-xs font-semibold cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => setCounterOffer(null)}
                  className="flex-1 min-h-[44px] rounded-md border border-[#111813]/25 text-xs font-semibold cursor-pointer"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <RoleBottomNav
        tabs={tabs}
        activeTab={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Buyer navigation"
      />
    </div>
  );
}
