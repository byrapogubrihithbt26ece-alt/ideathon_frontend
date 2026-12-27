export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface LocatedVillage extends GeoPoint {
  id: string;
  name: string;
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle distance in kilometers between two WGS84 coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Finds the nearest village node to a GPS coordinate using haversine distance.
 */
export function findNearestVillage<T extends LocatedVillage>(
  lat: number,
  lng: number,
  villages: readonly T[],
): { village: T; distanceKm: number } | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || villages.length === 0) {
    return null;
  }

  let bestVillage: T | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const village of villages) {
    if (!Number.isFinite(village.lat) || !Number.isFinite(village.lng)) {
      continue;
    }
    const distanceKm = haversineDistanceKm(lat, lng, village.lat, village.lng);
    if (distanceKm < bestDistance) {
      bestDistance = distanceKm;
      bestVillage = village;
    }
  }

  if (!bestVillage) {
    return null;
  }

  return {
    village: bestVillage,
    distanceKm: Number(bestDistance.toFixed(2)),
  };
}
