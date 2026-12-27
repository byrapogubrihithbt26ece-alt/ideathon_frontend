import { useEffect, useMemo, useState } from 'react';
import {
  BIO_INPUT_PRODUCTS,
  Language,
  RESIDUE_BUYERS,
  ScheduledOrder,
  UI_COPY,
} from '../data/cropData';
import {
  canRouteResidue,
  getFirstAllowedBuyer,
  ResidueStatus,
  sortBuyersForResidue,
} from '../utils/residueRouting';
import { WebPage } from './WebLayout';
import { EditorialBackdrop } from './EditorialBackdrop';

interface WebMarketPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  residueStatus?: ResidueStatus;
  preselectedBuyerId?: string | null;
  onClearPreselect?: () => void;
  orders: ScheduledOrder[];
  onScheduleOrder: (
    order: Omit<ScheduledOrder, 'id' | 'createdAt' | 'status'>,
    buyerId?: string,
  ) => boolean | void;
  onNavigate: (page: WebPage) => void;
}

type FilterCategory = 'all' | 'biomass' | 'paper' | 'mushroom' | 'compost';

export function WebMarketPage({
  language,
  onLanguageChange: _onLanguageChange,
  residueStatus = 'clean',
  preselectedBuyerId,
  onClearPreselect,
  orders,
  onScheduleOrder,
  onNavigate,
}: WebMarketPageProps) {
  const t = UI_COPY[language];
  const isContaminated = residueStatus === 'contaminated';
  const [mode, setMode] = useState<'sell' | 'buy'>('sell');
  const [filter, setFilter] = useState<FilterCategory>('all');
  const firstAllowedBuyer = useMemo(
    () => getFirstAllowedBuyer(RESIDUE_BUYERS, residueStatus) ?? RESIDUE_BUYERS[0],
    [residueStatus],
  );
  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(() => {
    if (preselectedBuyerId) {
      const pre = RESIDUE_BUYERS.find((b) => b.id === preselectedBuyerId);
      if (pre && canRouteResidue(residueStatus, pre)) return pre.id;
    }
    return firstAllowedBuyer.id;
  });
  const [sellQty, setSellQty] = useState<number>(20);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    BIO_INPUT_PRODUCTS[0].id,
  );
  const [buyQty, setBuyQty] = useState<number>(1);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedBuyerId) {
      const candidate = RESIDUE_BUYERS.find((b) => b.id === preselectedBuyerId);
      setMode('sell');
      setFilter('all');
      if (candidate && canRouteResidue(residueStatus, candidate)) {
        setSelectedBuyerId(candidate.id);
        setBlockedMsg(null);
      } else {
        setSelectedBuyerId(firstAllowedBuyer.id);
        setBlockedMsg(t.blockedOrderError);
      }
      setConfirmedMsg(null);
      onClearPreselect?.();
    }
  }, [preselectedBuyerId, onClearPreselect, residueStatus, firstAllowedBuyer.id, t.blockedOrderError]);

  useEffect(() => {
    const current = RESIDUE_BUYERS.find((b) => b.id === selectedBuyerId);
    if (!current || !canRouteResidue(residueStatus, current)) {
      setSelectedBuyerId(firstAllowedBuyer.id);
    }
  }, [residueStatus, selectedBuyerId, firstAllowedBuyer.id]);

  const selectedBuyer =
    RESIDUE_BUYERS.find((b) => b.id === selectedBuyerId) || firstAllowedBuyer;
  const selectedBuyerAllowed = canRouteResidue(residueStatus, selectedBuyer);
  const selectedProduct =
    BIO_INPUT_PRODUCTS.find((p) => p.id === selectedProductId) || BIO_INPUT_PRODUCTS[0];

  const visibleBuyers = useMemo(() => {
    const filtered =
      filter === 'all'
        ? RESIDUE_BUYERS
        : RESIDUE_BUYERS.filter((b) => b.category === filter);
    return sortBuyersForResidue(filtered, residueStatus);
  }, [filter, residueStatus]);

  const sellTotal = sellQty * selectedBuyer.ratePerQtl;
  const buyTotal = buyQty * selectedProduct.ratePerBag;

  const filterTabs: { id: FilterCategory; label: string }[] = [
    { id: 'all', label: 'All Buyers' },
    { id: 'biomass', label: 'Biomass' },
    { id: 'paper', label: 'Paper Mills' },
    { id: 'mushroom', label: 'Mushroom' },
    { id: 'compost', label: 'Compost' },
  ];

  const handleConfirm = () => {
    setBlockedMsg(null);
    if (mode === 'sell') {
      if (!canRouteResidue(residueStatus, selectedBuyer)) {
        setConfirmedMsg(null);
        setBlockedMsg(t.blockedOrderError);
        return;
      }
      const result = onScheduleOrder(
        {
          mode: 'sell',
          itemName: selectedBuyer.name,
          plot: `Plot 4B • ${selectedBuyer.material}${isContaminated ? ' (Contaminated)' : ''}`,
          quantityLabel: `${sellQty} qtl`,
          estimatedAmount: sellTotal,
          etaMinutes: selectedBuyer.etaMinutes,
        },
        selectedBuyer.id,
      );
      if (result === false) {
        setConfirmedMsg(null);
        setBlockedMsg(t.blockedOrderError);
        return;
      }
      setConfirmedMsg(
        `Pickup confirmed with ${selectedBuyer.shortName} (${selectedBuyer.etaMinutes} min ETA).`,
      );
    } else {
      onScheduleOrder({
        mode: 'buy',
        itemName: selectedProduct.name,
        plot: 'Delivery • Plot 4B, Nagri Block',
        quantityLabel: `${buyQty} ${buyQty === 1 ? 'bag' : 'bags'}`,
        estimatedAmount: buyTotal,
        etaMinutes: selectedProduct.etaMinutes,
      });
      setConfirmedMsg(
        `Order placed for ${buyQty} ${buyQty === 1 ? 'bag' : 'bags'} of ${selectedProduct.name}.`,
      );
    }
  };

  return (
    <div className="market-theme relative w-full min-h-[calc(100vh-4rem)] text-light-on-surface">
      <EditorialBackdrop imageSrc="/src/assets/images/bg_market_harvest_1797705123977.jpg" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8">
        {/* Storefront Preface Banner */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/15 text-[#f4f0e6]">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-label text-[#f4f0e6]/80">
              <span className="inline-block w-8 h-px bg-[#E0A526]" aria-hidden="true" />
              <span className="text-[#E0A526] font-semibold">Live Slot</span>
              <span aria-hidden="true">·</span>
              <span>Farmgate Loader</span>
              <span aria-hidden="true">·</span>
              <span>Plot 4B, Nagri Block</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className="material-symbols-outlined text-[28px] text-[#E0A526]"
                aria-hidden="true"
              >
                bolt
              </span>
              <h1
                className="text-3xl sm:text-4xl font-semibold leading-tight text-[#f4f0e6]"
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
              >
                {t.pickupHeading} — Residue Market
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Buy / Sell Mode Switcher */}
            <div
              role="tablist"
              aria-label="Trade mode"
              className="inline-flex items-center gap-1 p-1 rounded-md bg-black/40 backdrop-blur-md border border-white/20"
            >
              <button
                role="tab"
                type="button"
                aria-selected={mode === 'sell'}
                onClick={() => {
                  setMode('sell');
                  setConfirmedMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                  mode === 'sell'
                    ? 'bg-[#E0A526] text-[#0e1410]'
                    : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  sell
                </span>
                <span>{t.sellTab}</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={mode === 'buy'}
                onClick={() => {
                  setMode('buy');
                  setConfirmedMsg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded font-label text-label-md whitespace-nowrap transition-colors cursor-pointer ${
                  mode === 'buy'
                    ? 'bg-[#E0A526] text-[#0e1410]'
                    : 'text-[#f4f0e6]/80 hover:text-[#f4f0e6]'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  shopping_bag
                </span>
                <span>{t.buyTab}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Contaminated Residue Routing Rule Banner */}
        {isContaminated && mode === 'sell' && (
          <div
            role="alert"
            className="rounded-lg border-2 border-[#E0A526] bg-[#2a1d06]/95 backdrop-blur-md text-[#f4f0e6] px-5 py-4 flex items-start gap-3.5 shadow-lg"
          >
            <span
              className="material-symbols-outlined text-[24px] text-[#E0A526] shrink-0 mt-0.5"
              aria-hidden="true"
            >
              warning
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-title-md font-semibold text-[#f4f0e6]">
                {t.contaminatedBannerTitle}
              </h2>
              <p className="font-body text-sm text-[#e4e1d5] leading-relaxed">
                {t.contaminatedBannerBody}
              </p>
            </div>
          </div>
        )}

        {/* Main 2-Column Market Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Filter Bar + Cards Grid */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {mode === 'sell' && (
              <div
                role="tablist"
                aria-label="Buyer categories"
                className="flex flex-wrap items-center gap-2"
              >
                {filterTabs.map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setFilter(tab.id)}
                      className={`px-4 py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors cursor-pointer backdrop-blur-md ${
                        active
                          ? 'bg-[#E0A526] text-[#0e1410]'
                          : 'bg-black/40 border border-white/20 text-[#f4f0e6]/90 hover:border-[#E0A526]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {mode === 'sell' ? (
              <section
                aria-label="Quick residue buyers"
                className="grid grid-cols-1 sm:grid-cols-2 gap-5"
              >
                {visibleBuyers.map((buyer) => {
                  const allowed = canRouteResidue(residueStatus, buyer);
                  const isSelected = allowed && buyer.id === selectedBuyerId;
                  return (
                    <article
                      key={buyer.id}
                      aria-disabled={!allowed}
                      className={`rounded-lg backdrop-blur-md border p-5 flex flex-col justify-between gap-4 transition-colors shadow-lg ${
                        !allowed
                          ? 'bg-[#e5e2db]/75 border-[#111813]/15 opacity-65 grayscale-[0.85]'
                          : isSelected
                            ? 'bg-[#faf7f0]/94 border-[#E0A526] ring-2 ring-[#E0A526]'
                            : 'bg-[#faf7f0]/94 border-[#111813]/15 hover:border-[#E0A526]'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="rounded-md bg-light-surface-container-low p-4 flex items-center justify-between">
                          <span
                            className={`material-symbols-outlined text-[36px] ${
                              allowed ? buyer.iconColorClass : 'text-[#5b645d]'
                            }`}
                            aria-hidden="true"
                          >
                            {allowed ? buyer.icon : 'block'}
                          </span>
                          <div className="text-right font-mono text-xs text-light-on-surface-variant tabular-nums">
                            <span className="block font-semibold text-light-on-surface">
                              {buyer.etaMinutes} min pickup
                            </span>
                            <span>{buyer.distanceKm} km away</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-label flex-wrap">
                          {!allowed ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#BA1A1A]/15 text-[#8c1d18] font-semibold">
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                block
                              </span>
                              <span>{t.blockedBuyerBadge}</span>
                            </span>
                          ) : (
                            <span
                              className={
                                buyer.tagVariant === 'warning'
                                  ? 'text-light-warning font-semibold'
                                  : 'text-light-primary font-semibold'
                              }
                            >
                              {buyer.tagLabel}
                            </span>
                          )}
                          <span className="text-light-on-surface-variant tabular-nums">
                            {buyer.monthlyCapacityTons} t/mo capacity
                          </span>
                        </div>

                        <div>
                          <h2 className="font-title text-title-lg text-light-on-surface">
                            {buyer.name}
                          </h2>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {buyer.location} · {buyer.material}
                          </p>
                          {!allowed && (
                            <p className="mt-1.5 font-body text-xs font-semibold text-[#8c1d18]">
                              {t.blockedBuyerReason}
                            </p>
                          )}
                        </div>
                      </div>

                      <footer className="flex items-center justify-between gap-2 pt-3 border-t border-light-surface-container">
                        <div>
                          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                            ₹{buyer.ratePerQtl}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            {' '}
                            / qtl
                          </span>
                        </div>

                        {!allowed ? (
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="min-h-[38px] px-4 rounded-md border border-[#111813]/20 bg-[#d8d5ce] text-[#4b534d] font-label text-label-md whitespace-nowrap cursor-not-allowed"
                          >
                            Blocked
                          </button>
                        ) : isSelected ? (
                          <div className="inline-flex items-center rounded-md bg-light-primary text-light-on-primary">
                            <button
                              type="button"
                              aria-label="Decrease quintals"
                              onClick={() => {
                                setSellQty((q) => Math.max(5, q - 5));
                                setConfirmedMsg(null);
                              }}
                              className="w-9 h-9 inline-flex items-center justify-center font-label cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2 font-mono text-sm font-semibold tabular-nums">
                              {sellQty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quintals"
                              onClick={() => {
                                setSellQty((q) => q + 5);
                                setConfirmedMsg(null);
                              }}
                              className="w-9 h-9 inline-flex items-center justify-center font-label cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBuyerId(buyer.id);
                              setConfirmedMsg(null);
                              setBlockedMsg(null);
                            }}
                            className="min-h-[38px] px-4 rounded-md border border-light-primary bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer whitespace-nowrap"
                          >
                            SELL +
                          </button>
                        )}
                      </footer>
                    </article>
                  );
                })}
              </section>
            ) : (
              <section
                aria-label="Buy bio-inputs"
                className="grid grid-cols-1 sm:grid-cols-2 gap-5"
              >
                {BIO_INPUT_PRODUCTS.map((item) => {
                  const isSelected = item.id === selectedProductId;
                  return (
                    <article
                      key={item.id}
                      className={`rounded-lg bg-[#faf7f0]/94 backdrop-blur-md border p-5 flex flex-col justify-between gap-4 transition-colors shadow-lg ${
                        isSelected
                          ? 'border-[#E0A526] ring-2 ring-[#E0A526]'
                          : 'border-[#111813]/15 hover:border-[#E0A526]'
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="rounded-md bg-light-surface-container-low p-4 flex items-center justify-between">
                          <span
                            className="material-symbols-outlined text-[36px] text-light-primary"
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <div className="text-right font-mono text-xs text-light-on-surface-variant tabular-nums">
                            <span className="block font-semibold text-light-on-surface">
                              {item.etaMinutes} min delivery
                            </span>
                            <span>{item.packSize}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs font-label">
                          <span className="text-light-primary font-semibold">
                            {item.tagLabel}
                          </span>
                          <span className="text-light-on-surface-variant">
                            {item.fpoPartner}
                          </span>
                        </div>

                        <div>
                          <h2 className="font-title text-title-lg text-light-on-surface">
                            {item.name}
                          </h2>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <footer className="flex items-center justify-between gap-2 pt-3 border-t border-light-surface-container">
                        <div>
                          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                            ₹{item.ratePerBag}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface-variant">
                            {' '}
                            / bag
                          </span>
                        </div>

                        {isSelected ? (
                          <div className="inline-flex items-center rounded-md bg-light-primary text-light-on-primary">
                            <button
                              type="button"
                              aria-label="Decrease bags"
                              onClick={() => {
                                setBuyQty((q) => Math.max(1, q - 1));
                                setConfirmedMsg(null);
                              }}
                              className="w-9 h-9 inline-flex items-center justify-center font-label cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2 font-mono text-sm font-semibold tabular-nums">
                              {buyQty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase bags"
                              onClick={() => {
                                setBuyQty((q) => q + 1);
                                setConfirmedMsg(null);
                              }}
                              className="w-9 h-9 inline-flex items-center justify-center font-label cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProductId(item.id);
                              setBuyQty(1);
                              setConfirmedMsg(null);
                            }}
                            className="min-h-[38px] px-4 rounded-md border border-light-primary bg-light-primary-container text-light-on-primary-container font-label text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors cursor-pointer whitespace-nowrap"
                          >
                            BUY +
                          </button>
                        )}
                      </footer>
                    </article>
                  );
                })}
              </section>
            )}
          </div>

          {/* Right 4 Columns: Sticky Checkout & Recent Pickups Ledger */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 flex flex-col gap-6">
            <div className="rounded-lg bg-[#0e1410]/88 backdrop-blur-md border border-white/15 text-[#f4f0e6] p-6 flex flex-col gap-5 shadow-xl">
              <div>
                <span className="block font-label text-label-sm text-light-primary-container">
                  {mode === 'sell' ? 'Selected Residue Pickup' : 'Selected Bio-Input Order'}
                </span>
                <h2 className="font-headline text-headline-md text-light-surface mt-1">
                  {mode === 'sell' ? selectedBuyer.name : selectedProduct.name}
                </h2>
                <p className="font-body text-body-md text-light-surface/80 mt-0.5">
                  {mode === 'sell'
                    ? `${selectedBuyer.etaMinutes} min pickup · ${selectedBuyer.location}`
                    : `${selectedProduct.etaMinutes} min delivery · ${selectedProduct.fpoPartner}`}
                </p>
              </div>

              <div className="border-t border-white/15 pt-4 flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-light-surface/75">Quantity</span>
                  <span className="font-mono tabular-nums">
                    {mode === 'sell'
                      ? `${sellQty} qtl`
                      : `${buyQty} ${buyQty === 1 ? 'bag' : 'bags'}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-surface/75">Rate</span>
                  <span className="font-mono tabular-nums">
                    {mode === 'sell'
                      ? `₹${selectedBuyer.ratePerQtl} / qtl`
                      : `₹${selectedProduct.ratePerBag} / bag`}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/15 font-title text-title-lg">
                  <span>{mode === 'sell' ? 'Estimated Payout' : 'Order Total'}</span>
                  <span className="font-mono tabular-nums">
                    ₹{(mode === 'sell' ? sellTotal : buyTotal).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={mode === 'sell' && !selectedBuyerAllowed}
                onClick={handleConfirm}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {confirmedMsg ? 'check_circle' : 'local_shipping'}
                </span>
                <span>{mode === 'sell' ? 'Schedule Pickup' : 'Order Now'}</span>
              </button>

              {blockedMsg && (
                <div
                  role="alert"
                  className="rounded-md bg-[#BA1A1A]/20 border border-[#ff9e96]/40 px-3.5 py-2.5 font-body text-sm text-[#ffd6d2]"
                >
                  {blockedMsg}
                </div>
              )}

              {confirmedMsg && (
                <div
                  role="status"
                  className="rounded-md bg-white/10 px-3.5 py-2.5 font-body text-sm text-light-primary-container"
                >
                  {confirmedMsg}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('officer')}
                    className="underline font-semibold cursor-pointer"
                  >
                    Track in Officer HQ
                  </button>
                </div>
              )}
            </div>

            {/* Recent Synced Orders */}
            <section className="rounded-lg border border-[#111813]/15 bg-[#faf7f0]/94 backdrop-blur-md shadow-lg p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-light-on-surface">
                  Active Orders ({orders.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('officer')}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Supply Chain
                </button>
              </div>
              <div className="divide-y divide-light-surface-container">
                {orders.slice(0, 4).map((o) => (
                  <div key={o.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="block font-title font-semibold text-light-on-surface truncate">
                        {o.itemName}
                      </span>
                      <span className="block font-body text-xs text-light-on-surface-variant">
                        {o.quantityLabel} · {o.status}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-light-on-surface tabular-nums shrink-0">
                      ₹{o.estimatedAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
