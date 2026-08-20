import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

export interface CompressedPhoto {
  uri: string;
  base64: string;
}

// Komprese před uploadem: ~1024px šířka, JPEG q0.7 → drží nízký AI náklad.
async function compress(uri: string): Promise<CompressedPhoto> {
  const out = await manipulateAsync(uri, [{ resize: { width: 1024 } }], {
    compress: 0.7,
    format: SaveFormat.JPEG,
    base64: true,
  });
  return { uri: out.uri, base64: out.base64 ?? '' };
}

/** Vyfotí fotoaparátem. Vrátí null, když uživatel zruší. Vyhodí při chybě/oprávnění. */
export async function takePhoto(): Promise<CompressedPhoto | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error('Bez přístupu k fotoaparátu nelze fotit.');
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets?.[0]) return null;
  return compress(res.assets[0].uri);
}

/** Vybere z galerie. Vrátí null při zrušení. */
export async function pickPhoto(): Promise<CompressedPhoto | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error('Bez přístupu ke galerii nelze vybrat fotku.');
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (res.canceled || !res.assets?.[0]) return null;
  return compress(res.assets[0].uri);
}
