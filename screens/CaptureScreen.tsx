import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Capture'>;

// 1c/1d — Capture. Prázdný stav (výzva + hledáček) → náhled pořízené fotky.
// Reálné foto přijde přes expo-image-picker (T3); tady mock přepnutím stavu.
export default function CaptureScreen({ navigation }: Props) {
  const [photo, setPhoto] = useState(false);

  if (!photo) {
    return (
      <Screen style={styles.root}>
        <View style={styles.topRow}>
          <MonoLabel color={colors.ink} style={styles.brand}>
            AGORA
          </MonoLabel>
          <GhostButton
            label="MOJE POPTÁVKY"
            color={colors.faint}
            onPress={() => navigation.navigate('MyRequests')}
          />
        </View>

        <View style={{ height: 56 }} />
        <Text style={styles.h1}>Vyfoťte, co potřebujete udělat.</Text>
        <Text style={styles.sub}>
          Z fotky sestavíme profesionální poptávku — typ práce, rozsah, materiál a
          otázky pro řemeslníka.
        </Text>

        <View style={styles.viewfinderWrap}>
          <PhotoPlaceholder
            label="HLEDÁČEK — CELÝ ZÁBĚR MÍSTA"
            style={styles.viewfinder}
          />
        </View>

        <PrimaryButton label="Vyfotit" onPress={() => setPhoto(true)} />
        <GhostButton label="Vybrat z galerie" onPress={() => setPhoto(true)} />
      </Screen>
    );
  }

  // 1d — náhled: fotka je hrdina (na celou šířku), akce dole.
  return (
    <Screen style={styles.previewRoot}>
      <PhotoPlaceholder label="FOTO — ROZBITÁ KOUPELNA" style={styles.hero} />
      <View style={styles.previewActions}>
        <Text style={styles.previewHint}>
          Je na fotce vidět celý rozsah práce? Detaily můžete přifotit později.
        </Text>
        <PrimaryButton
          label="Vytvořit poptávku"
          onPress={() => navigation.navigate('Analyzing')}
        />
        <GhostButton label="Vyfotit znovu" onPress={() => setPhoto(false)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 24 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  brand: { letterSpacing: 2.4 },
  h1: {
    fontFamily: fonts.sansBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  sub: {
    marginTop: 16,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 25,
    color: colors.muted,
    maxWidth: 320,
  },
  viewfinderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 32,
  },
  viewfinder: {
    width: '100%',
    aspectRatio: 3 / 4,
    maxHeight: 320,
    backgroundColor: 'transparent',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  // preview
  previewRoot: { paddingHorizontal: 0 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  previewActions: { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 8 },
  previewHint: {
    marginBottom: 18,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
  },
});
