import { useEffect, useMemo, useState } from 'react';
import {
  AppScreen,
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
import { UtilityTopRow } from './MobileHeader';
import { MobileBottomNav } from './MobileBottomNav';

interface ResidueMarketScreenProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  residueStatus?: ResidueStatus;
  preselectedBuyerId?: string | null;
  onClearPreselect?: () => void;
  onScheduleOrder: (
    order: Omit<ScheduledOrder, 'id' | 'createdAt' | 'status'>,
    buyerId?: string,
  ) => boolean | void;
  recentOrdersCount: number;
  onNavigate: (screen: AppScreen) => void;
}

type FilterCategory = 'all' | 'biomass' | 'paper' | 'mushroom' | 'compost';

export function ResidueMarketScreen({
  language,
  onLanguageChange,
  residueStatus = 'clean',
  preselectedBuyerId,
  onClearPreselect,
  onScheduleOrder,
  recentOrdersCount,
  onNavigate,
}: ResidueMarketScreenProps) {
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
  const [confirmedText, setConfirmedText] = useState<string | null>(null);
  const [blockedText, setBlockedText] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedBuyerId) {
      const candidate = RESIDUE_BUYERS.find((b) => b.id === preselectedBuyerId);
      setMode('sell');
      setFilter('all');
      if (candidate && canRouteResidue(residueStatus, candidate)) {
        setSelectedBuyerId(candidate.id);
        setBlockedText(null);
      } else {
        setSelectedBuyerId(firstAllowedBuyer.id);
        setBlockedText(t.blockedOrderError);
      }
      setConfirmedText(null);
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
    setBlockedText(null);
    if (mode === 'sell') {
      if (!canRouteResidue(residueStatus, selectedBuyer)) {
        setConfirmedText(null);
        setBlockedText(t.blockedOrderError);
        return;
      }
      const res = onScheduleOrder(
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
      if (res === false) {
        setConfirmedText(null);
        setBlockedText(t.blockedOrderError);
        return;
      }
      setConfirmedText(`Confirmed • ${selectedBuyer.etaMinutes} min`);
    } else {
      onScheduleOrder({
        mode: 'buy',
        itemName: selectedProduct.name,
        plot: `Delivery • Plot 4B, Nagri Block`,
        quantityLabel: `${buyQty} ${buyQty === 1 ? 'bag' : 'bags'}`,
        estimatedAmount: buyTotal,
        etaMinutes: selectedProduct.etaMinutes,
      });
      setConfirmedText(`Ordered • ${selectedProduct.etaMinutes} min`);
    }
  };

  const handleModeSwitch = (nextMode: 'sell' | 'buy') => {
    setMode(nextMode);
    setConfirmedText(null);
  };

  return (
    <div className="market-theme min-h-full w-full bg-light-surface text-light-on-surface flex flex-col justify-between">
      {/* Sticky Header: Shell Parity + Quick Pickup Preface */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
        <UtilityTopRow language={language} onLanguageChange={onLanguageChange} />

        {/* Quick Pickup Preface */}
        <div className="flex items-center justify-between gap-gutter-sm pt-1">
          <div className="min-w-0">
            <div className="flex items-center gap-gutter-xs">
              <span
                className="material-symbols-outlined text-[20px] text-light-secondary shrink-0"
                aria-hidden="true"
              >
                bolt
              </span>
              <h1 className="font-headline text-headline-lg-mobile text-light-on-surface leading-tight truncate">
                {t.pickupHeading}
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant truncate">
              {t.pickupSub}
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded bg-light-warning-container text-light-on-warning-container font-label text-label-sm">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              local_shipping
            </span>
            <span>LIVE SLOT</span>
          </span>
        </div>

        {/* Buy / Sell Mode Switcher */}
        <div
          role="tablist"
          aria-label="Trade mode"
          className="grid grid-cols-2 gap-gutter-xs p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'sell'}
            onClick={() => handleModeSwitch('sell')}
            className={`inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded font-label text-label-md transition-colors duration-state-change cursor-pointer ${
              mode === 'sell'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              sell
            </span>
            <span className="whitespace-nowrap">{t.sellTab}</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === 'buy'}
            onClick={() => handleModeSwitch('buy')}
            className={`inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded font-label text-label-md transition-colors duration-state-change cursor-pointer ${
              mode === 'buy'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              shopping_bag
            </span>
            <span className="whitespace-nowrap">{t.buyTab}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin py-gutter-md pb-24 flex flex-col gap-gutter-md">
        {mode === 'sell' ? (
          <>
            {isContaminated && (
              <div
                role="alert"
                className="rounded-md border-2 border-light-secondary bg-light-warning-container text-light-on-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
                  warning
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-sm font-semibold">{t.contaminatedBannerTitle}</span>
                  <span className="font-body text-xs leading-snug">{t.contaminatedBannerBody}</span>
                </div>
              </div>
            )}

            {/* Horizontal Category Tabs */}
            <div className="w-full">
              <div
                role="tablist"
                aria-label="Buyer categories"
                className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs"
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
                      className={`shrink-0 inline-flex items-center min-h-[36px] px-gutter-md py-1 rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-state-change cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* SELL MODE: 2-Column Quick Grid */}
            <section aria-label="Quick residue buyers" className="grid grid-cols-2 gap-gutter-md">
              {visibleBuyers.map((buyer) => {
                const allowed = canRouteResidue(residueStatus, buyer);
                const isSelected = allowed && buyer.id === selectedBuyerId;
                return (
                  <article
                    key={buyer.id}
                    aria-disabled={!allowed}
                    className={`rounded-md border p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors ${
                      !allowed
                        ? 'bg-light-surface-container-low border-light-outline-variant opacity-65 grayscale-[0.85]'
                        : isSelected
                          ? 'bg-light-surface-container-lowest border-light-primary ring-1 ring-light-primary'
                          : 'bg-light-surface-container-lowest border-light-outline-variant'
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="rounded bg-light-surface-container-low p-gutter-sm flex flex-col justify-between min-h-[84px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm tabular-nums">
                            <span
                              className="material-symbols-outlined text-[12px] text-light-primary"
                              aria-hidden="true"
                            >
                              schedule
                            </span>
                            <span>{buyer.etaMinutes}m</span>
                          </span>
                          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                            {buyer.distanceKm} km
                          </span>
                        </div>
                        <div className="flex items-center justify-center py-1">
                          <span
                            className={`material-symbols-outlined text-[32px] ${
                              allowed ? buyer.iconColorClass : 'text-light-on-surface-variant'
                            }`}
                            aria-hidden="true"
                          >
                            {allowed ? buyer.icon : 'block'}
                          </span>
                        </div>
                      </div>

                      {!allowed ? (
                        <span
                          role="status"
                          className="self-start inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
                        >
                          {t.blockedBuyerBadge}
                        </span>
                      ) : (
                        <span
                          role="status"
                          className={`self-start inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                            buyer.tagVariant === 'warning'
                              ? 'bg-light-warning-container text-light-on-warning-container'
                              : 'bg-light-success-container text-light-on-success-container'
                          }`}
                        >
                          {buyer.tagLabel}
                        </span>
                      )}

                      <div>
                        <h2 className="font-title text-title-md text-light-on-surface leading-snug">
                          {buyer.name}
                        </h2>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {buyer.location}
                        </p>
                        {!allowed && (
                          <p className="mt-1 font-body text-[11px] font-semibold text-light-error leading-snug">
                            {t.blockedBuyerReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <footer className="flex items-center justify-between gap-1 pt-1">
                      <div>
                        <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
                          ₹{buyer.ratePerQtl}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          /qtl
                        </span>
                      </div>

                      {!allowed ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="min-h-[36px] px-gutter-md rounded border border-light-outline-variant bg-light-surface-container text-light-on-surface-variant font-label text-label-md whitespace-nowrap cursor-not-allowed"
                        >
                          Blocked
                        </button>
                      ) : isSelected ? (
                        <div className="inline-flex items-center rounded bg-light-primary text-light-on-primary">
                          <button
                            type="button"
                            aria-label="Decrease quintals"
                            onClick={() => {
                              setSellQty((q) => Math.max(5, q - 5));
                              setConfirmedText(null);
                            }}
                            className="w-7 h-9 inline-flex items-center justify-center font-label text-label-md cursor-pointer"
                          >
                            -
                          </button>
                          <span className="px-1 font-label text-label-md tabular-nums">
                            {sellQty}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quintals"
                            onClick={() => {
                              setSellQty((q) => q + 5);
                              setConfirmedText(null);
                            }}
                            className="w-7 h-9 inline-flex items-center justify-center font-label text-label-md cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBuyerId(buyer.id);
                            setConfirmedText(null);
                            setBlockedText(null);
                          }}
                          className="min-h-[36px] px-gutter-md rounded border border-light-primary bg-light-primary-container text-light-on-primary-container font-label text-label-md whitespace-nowrap cursor-pointer hover:bg-light-primary hover:text-light-on-primary transition-colors"
                        >
                          SELL +
                        </button>
                      )}
                    </footer>
                  </article>
                );
              })}
            </section>
          </>
        ) : (
          /* BUY MODE: 2-Column Bio-Inputs Grid */
          <section aria-label="Buy bio-inputs" className="grid grid-cols-2 gap-gutter-md">
            {BIO_INPUT_PRODUCTS.map((item) => {
              const isSelected = item.id === selectedProductId;
              return (
                <article
                  key={item.id}
                  className={`rounded-md bg-light-surface-container-lowest border p-gutter-md flex flex-col justify-between gap-gutter-sm transition-colors ${
                    isSelected ? 'border-light-primary ring-1 ring-light-primary' : 'border-light-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="rounded bg-light-surface-container-low p-gutter-sm flex flex-col justify-between min-h-[84px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm tabular-nums">
                          <span
                            className="material-symbols-outlined text-[12px] text-light-primary"
                            aria-hidden="true"
                          >
                            schedule
                          </span>
                          <span>{item.etaMinutes}m</span>
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                          {item.packSize}
                        </span>
                      </div>
                      <div className="flex items-center justify-center py-1">
                        <span
                          className="material-symbols-outlined text-[32px] text-light-primary"
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                      </div>
                    </div>

                    <span className="self-start inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm">
                      {item.tagLabel}
                    </span>

                    <div>
                      <h2 className="font-title text-title-md text-light-on-surface leading-snug">
                        {item.name}
                      </h2>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <footer className="flex items-center justify-between gap-1 pt-1">
                    <div>
                      <span className="font-headline text-title-lg text-light-on-surface tabular-nums">
                        ₹{item.ratePerBag}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        /bag
                      </span>
                    </div>

                    {isSelected ? (
                      <div className="inline-flex items-center rounded bg-light-primary text-light-on-primary">
                        <button
                          type="button"
                          aria-label="Decrease bags"
                          onClick={() => {
                            setBuyQty((q) => Math.max(1, q - 1));
                            setConfirmedText(null);
                          }}
                          className="w-7 h-9 inline-flex items-center justify-center font-label text-label-md cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-1 font-label text-label-md tabular-nums">
                          {buyQty}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase bags"
                          onClick={() => {
                            setBuyQty((q) => q + 1);
                            setConfirmedText(null);
                          }}
                          className="w-7 h-9 inline-flex items-center justify-center font-label text-label-md cursor-pointer"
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
                          setConfirmedText(null);
                        }}
                        className="min-h-[36px] px-gutter-md rounded border border-light-primary bg-light-primary-container text-light-on-primary-container font-label text-label-md whitespace-nowrap cursor-pointer hover:bg-light-primary hover:text-light-on-primary transition-colors"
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

        {recentOrdersCount > 0 && confirmedText && (
          <div
            role="status"
            className="rounded-md bg-light-primary-container text-light-on-primary-container border border-light-primary px-gutter-md py-gutter-sm flex items-center justify-between gap-2"
          >
            <span className="font-label text-label-md">
              Slot synced with District HQ ({recentOrdersCount} active)
            </span>
            <button
              type="button"
              onClick={() => onNavigate('officer-dashboard')}
              className="font-label text-label-sm underline whitespace-nowrap cursor-pointer"
            >
              View HQ
            </button>
          </div>
        )}
      </main>

      {/* Sticky Bottom Pickup / Order Bar */}
      <div className="sticky bottom-16 z-20 px-page-margin pb-gutter-sm pointer-events-none">
        <div className="pointer-events-auto rounded-md bg-light-on-surface text-light-surface px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm shadow-md">
          <div className="min-w-0">
            <p className="font-title text-title-md text-light-surface tabular-nums truncate">
              {mode === 'sell'
                ? `${sellQty} qtl • Est. ₹${sellTotal.toLocaleString('en-IN')}`
                : `${buyQty} ${buyQty === 1 ? 'bag' : 'bags'} • ₹${buyTotal.toLocaleString('en-IN')}`}
            </p>
            <p className="font-label text-label-sm text-light-primary-container truncate">
              {mode === 'sell'
                ? `${selectedBuyer.etaMinutes} min pickup • ${selectedBuyer.shortName}`
                : `${selectedProduct.etaMinutes} min delivery • ${selectedProduct.fpoPartner}`}
            </p>
          </div>
          <button
            type="button"
            disabled={mode === 'sell' && !selectedBuyerAllowed}
            onClick={handleConfirm}
            className="shrink-0 inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-label text-label-md whitespace-nowrap cursor-pointer hover:brightness-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {confirmedText ? 'check_circle' : 'local_shipping'}
            </span>
            <span>
              {confirmedText || (mode === 'sell' ? 'Schedule Pickup' : 'Order Now')}
            </span>
          </button>
        </div>
        {blockedText && (
          <div
            role="alert"
            className="pointer-events-auto mt-2 rounded bg-light-error-container text-light-on-error-container border border-light-error px-3 py-2 text-xs font-semibold"
          >
            {blockedText}
          </div>
        )}
      </div>

      {/* Bottom Navigation Bar (Shell Parity) */}
      <MobileBottomNav
        activeScreen="residue-market"
        language={language}
        onNavigate={onNavigate}
      />
    </div>
  );
}
