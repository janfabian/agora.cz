import React, { useEffect, useState } from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { PhotoPlaceholder } from './ui';
import { getPhotoUrl } from '../lib/jobs';

/**
 * Zobrazí fotku z privátního Storage bucketu přes dočasný signed URL.
 * Dokud se URL nenačte (nebo při chybě) ukáže šedý placeholder — nikdy nespadne.
 */
export function JobPhoto({
  path,
  style,
  label,
}: {
  path?: string | null;
  style?: StyleProp<ImageStyle>;
  label?: string;
}) {
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!path) {
      setUri(null);
      return;
    }
    getPhotoUrl(path)
      .then((url) => active && setUri(url))
      .catch(() => active && setUri(null));
    return () => {
      active = false;
    };
  }, [path]);

  if (!uri) return <PhotoPlaceholder label={label} style={style as never} />;
  return <Image source={{ uri }} style={style} resizeMode="cover" />;
}
