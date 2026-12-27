import type {
  BuyerBusinessType,
  Offer,
  Outbreak,
  ResidueLot,
  Subsidy,
} from '../types/roles';
import { isSafeProcessingBuyerType } from '../types/roles';

/**
 * Pure business rules for role-based portals so they can be unit-tested with node:test.
 * NOTE: Server-side FastAPI endpoints must mirror and enforce all of these checks.
 */

export function filterLotsForBuyer(
  lots: readonly ResidueLot[],
  buyerType?: BuyerBusinessType,
): ResidueLot[] {
  const allowContaminated = isSafeProcessingBuyerType(buyerType);
  return lots.filter((lot) => lot.status === 'clean' || allowContaminated);
}

export function filterOffersForLot(
  lot: Pick<ResidueLot, 'status'>,
  offers: readonly Offer[],
): Offer[] {
  if (lot.status === 'contaminated') {
    return offers.filter((offer) => isSafeProcessingBuyerType(offer.buyerType));
  }
  return [...offers];
}

export function filterOutbreaksByDistrict(
  outbreaks: readonly Outbreak[],
  district: string,
): Outbreak[] {
  const norm = district.trim().toLowerCase();
  return outbreaks.filter((o) => o.district.trim().toLowerCase() === norm);
}

export function filterSubsidiesByDistrict(
  subsidies: readonly Subsidy[],
  district: string,
): Subsidy[] {
  const norm = district.trim().toLowerCase();
  return subsidies.filter((s) => s.district.trim().toLowerCase() === norm);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOutbreaksCsv(outbreaks: readonly Outbreak[]): string {
  const headers = [
    'ID',
    'Type',
    'Crop',
    'Severity',
    'Status',
    'Village',
    'District',
    'Reported By',
    'Reported Date',
    'Notes',
  ];
  const rows = outbreaks.map((o) =>
    [
      o.id,
      o.type,
      o.crop,
      o.severity,
      o.status,
      o.village,
      o.district,
      o.reportedBy,
      o.reportedAt,
      o.notes,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function validateBuyerOfferInput(input: {
  pricePerQuintal: number;
  quantityQuintals: number;
  maxQuantityQuintals: number;
  pickupDate: string;
}): string | null {
  if (!Number.isFinite(input.pricePerQuintal) || input.pricePerQuintal <= 0) {
    return 'Enter a valid price per quintal greater than 0.';
  }
  if (!Number.isFinite(input.quantityQuintals) || input.quantityQuintals <= 0) {
    return 'Enter a quantity greater than 0 quintals.';
  }
  if (input.quantityQuintals > input.maxQuantityQuintals) {
    return `Quantity cannot exceed the available lot size (${input.maxQuantityQuintals} qtl).`;
  }
  if (!input.pickupDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.pickupDate)) {
    return 'Choose a valid pickup date.';
  }
  return null;
}
