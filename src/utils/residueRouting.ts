import type { ResidueBuyer } from '../data/cropData';

export type ResidueStatus = 'contaminated' | 'clean';

/**
 * Core residue routing safety rule:
 * Contaminated residue cannot be sent to clean-only buyers (paper mills,
 * mushroom co-ops, or cattle fodder channels). It may only go to compost
 * or biogas outlets where `acceptsContaminated === true`.
 */
export function canRouteResidue(
  residueStatus: ResidueStatus,
  buyer: Pick<ResidueBuyer, 'acceptsContaminated'>,
): boolean {
  if (residueStatus === 'contaminated' && !buyer.acceptsContaminated) {
    return false;
  }
  return true;
}

/**
 * Returns a new buyer array sorted with allowed buyers first while preserving
 * each group's original relative ordering.
 */
export function sortBuyersForResidue<T extends Pick<ResidueBuyer, 'acceptsContaminated'>>(
  buyers: readonly T[],
  residueStatus: ResidueStatus,
): T[] {
  const allowed: T[] = [];
  const blocked: T[] = [];
  for (const buyer of buyers) {
    if (canRouteResidue(residueStatus, buyer)) {
      allowed.push(buyer);
    } else {
      blocked.push(buyer);
    }
  }
  return [...allowed, ...blocked];
}

export function getFirstAllowedBuyer<T extends Pick<ResidueBuyer, 'id' | 'acceptsContaminated'>>(
  buyers: readonly T[],
  residueStatus: ResidueStatus,
): T | null {
  return buyers.find((buyer) => canRouteResidue(residueStatus, buyer)) ?? null;
}
