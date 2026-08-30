import * as Location from 'expo-location';

export interface Coords {
  lat: number;
  lng: number;
}

// GDPR minimalizace: zaokrouhlíme na ~3 desetiny (~cca úroveň ulice, ~100 m).
// Operátor potřebuje jen "kde v okolí", ne sub-metr polohu bydliště.
export function roundCoord(n: number): number {
  return Math.round(n * 1000) / 1000;
}

const TIMEOUT_MS = 8000;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    p,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

/**
 * Best-effort poloha zakázky. NIKDY nevyhodí a NIKDY neblokuje hlavní flow:
 * při odmítnutí souhlasu, nedostupnosti nebo timeoutu vrátí null (poptávka
 * se pak vytvoří bez polohy). Souřadnice jsou zaokrouhlené.
 */
export async function getJobLocation(): Promise<Coords | null> {
  try {
    const perm = await withTimeout(Location.requestForegroundPermissionsAsync(), TIMEOUT_MS);
    if (!perm || !perm.granted) return null;

    const pos = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      TIMEOUT_MS,
    );
    if (!pos) return null;

    return { lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude) };
  } catch {
    return null;
  }
}
