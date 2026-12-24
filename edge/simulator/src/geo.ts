import type { GeoPoint } from '@road-safety/contracts';

const EARTH_RADIUS_M = 6_371_000;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceM(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Compass direction from a to b: 0 is north, 90 is east. */
export function headingDeg(a: GeoPoint, b: GeoPoint): number {
  const dLng = toRadians(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(toRadians(b.lat));
  const x =
    Math.cos(toRadians(a.lat)) * Math.sin(toRadians(b.lat)) -
    Math.sin(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Finds the position after driving a distance along a loop of road points. */
export function positionOnLoop(
  loop: GeoPoint[],
  travelledM: number,
): { position: GeoPoint; headingDeg: number } {
  const segments = loop.slice(1).map((to, index) => {
    const from = loop[index] ?? to;
    return { from, to, lengthM: distanceM(from, to) };
  });
  const loopLengthM = segments.reduce((sum, { lengthM }) => sum + lengthM, 0);
  if (loopLengthM === 0) throw new Error('A route needs at least two different points');

  let remainingM = travelledM % loopLengthM;
  for (const { from, to, lengthM } of segments) {
    if (lengthM > 0 && remainingM <= lengthM) {
      const share = remainingM / lengthM;
      const position = {
        lat: from.lat + (to.lat - from.lat) * share,
        lng: from.lng + (to.lng - from.lng) * share,
      };
      return { position, headingDeg: headingDeg(from, to) };
    }
    remainingM -= lengthM;
  }
  // Only reachable through rounding at the very end of the loop.
  return positionOnLoop(loop, 0);
}
