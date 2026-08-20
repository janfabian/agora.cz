import React, { useState } from 'react';
import { Text, View, Image, StyleSheet, ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { takePhoto, pickPhoto, type CompressedPhoto } from '../lib/photo';
import { createJob } from '../lib/jobs';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Capture'>;

// 1c/1d — Capture. Reálné focení (expo-image-picker) → náhled → upload + AI job.
export default function CaptureScreen({ navigation }: Props) {
  const [photo, setPhoto] = useState<CompressedPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function acquire(source: 'camera' | 'gallery') {
    setError(null);
    try {
      const result = source === 'camera' ? await takePhoto() : await pickPhoto();
      if (result) setPhoto(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fotku se nepodařilo načíst.');
    }
  }

  async function submit() {
    if (!photo) return;
    setBusy(true);
    setError(null);
    try {
      const jobId = await createJob(photo.base64);
      navigation.navigate('Analyzing', { jobId, photoUri: photo.uri });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Poptávku se nepodařilo vytvořit.');
    } finally {
      setBusy(false);
    }
  }

  // Prázdný stav — výzva + hledáček.
  if (!photo) {
    return (
      <Screen style={styles.root}>
        <View style={styles.topRow}>
          <MonoLabel color={colors.ink} style={styles.brand}>AGORA</MonoLabel>
          <GhostButton label="MOJE POPTÁVKY" color={colors.faint} onPress={() => navigation.navigate('MyRequests')} />
        </View>

        <View style={{ height: 56 }} />
        <Text style={styles.h1}>Vyfoťte, co potřebujete udělat.</Text>
        <Text style={styles.sub}>
          Z fotky sestavíme profesionální poptávku — typ práce, rozsah, materiál a
          otázky pro řemeslníka.
        </Text>

        <View style={styles.viewfinderWrap}>
          <PhotoPlaceholder label="HLEDÁČEK — CELÝ ZÁBĚR MÍSTA" style={styles.viewfinder} />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton label="Vyfotit" onPress={() => acquire('camera')} />
        <GhostButton label="Vybrat z galerie" onPress={() => acquire('gallery')} />
      </Screen>
    );
  }

  // Náhled pořízené fotky.
  return (
    <Screen style={styles.previewRoot}>
      <Image source={{ uri: photo.uri }} style={styles.hero} resizeMode="cover" />
      <View style={styles.previewActions}>
        <Text style={styles.previewHint}>
          Je na fotce vidět celý rozsah práce? Detaily můžete přifotit později.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.busyText}>Odesílám fotku…</Text>
          </View>
        ) : (
          <>
            <PrimaryButton label="Vytvořit poptávku" onPress={submit} />
            <GhostButton label="Vyfotit znovu" onPress={() => setPhoto(null)} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 24 },
  topRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  brand: { letterSpacing: 2.4 },
  h1: { fontFamily: fonts.sansBold, fontSize: 32, lineHeight: 36, letterSpacing: -0.6, color: colors.ink },
  sub: { marginTop: 16, fontFamily: fonts.sans, fontSize: 16, lineHeight: 25, color: colors.muted, maxWidth: 320 },
  viewfinderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', marginVertical: 32 },
  viewfinder: {
    width: '100%',
    aspectRatio: 3 / 4,
    maxHeight: 320,
    backgroundColor: 'transparent',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  error: { marginBottom: 12, fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.accent },
  previewRoot: { paddingHorizontal: 0 },
  hero: { flex: 1, width: '100%', backgroundColor: colors.photo },
  previewActions: { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 8 },
  previewHint: { marginBottom: 18, fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.muted },
  busy: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  busyText: { fontFamily: fonts.sansMed, fontSize: 15, color: colors.muted },
});
