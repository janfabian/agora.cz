import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CaptureError'>;

// 1f — chyba: rozmazaná fotka. Nikdy nefabrikovat zadání; nabídnout konkrétní nápravu.
export default function CaptureErrorScreen({ navigation }: Props) {
  return (
    <Screen style={styles.root}>
      <PhotoPlaceholder label="FOTO — ROZMAZANÉ" style={styles.blurPhoto} />

      <View style={styles.body}>
        <MonoLabel color={colors.accent} style={styles.kicker}>
          NELZE ANALYZOVAT
        </MonoLabel>
        <Text style={styles.h1}>Fotka je rozmazaná</Text>
        <Text style={styles.sub}>
          Nedokážeme z ní bezpečně určit rozsah práce. Radši ji přifoťte znovu, ať
          poptávka nestojí na odhadu.
        </Text>

        <View style={styles.tips}>
          <Tip n="01" text="Držte telefon chvíli v klidu, po zaostření teprve fotěte." />
          <Tip n="02" text="Rozsviťte světlo nebo otevřete dveře — potřebujeme detail povrchu." />
        </View>

        <View style={{ flex: 1 }} />
        <PrimaryButton label="Přifotit znovu" onPress={() => navigation.goBack()} />
        <GhostButton label="Použít i tak" color={colors.faint} onPress={() => navigation.goBack()} />
      </View>
    </Screen>
  );
}

function Tip({ n, text }: { n: string; text: string }) {
  return (
    <View style={styles.tip}>
      <Text style={styles.tipNum}>{n}</Text>
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: 0 },
  blurPhoto: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    // RN nepodporuje CSS blur na View; tmavší placeholder signalizuje „rozmazané".
    backgroundColor: colors.photo,
    opacity: 0.85,
  },
  body: { flex: 1, paddingHorizontal: 28, paddingTop: 32, paddingBottom: 8 },
  kicker: { letterSpacing: 1.6 },
  h1: {
    marginTop: 14,
    fontFamily: fonts.sansBold,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  sub: {
    marginTop: 12,
    fontFamily: fonts.sans,
    fontSize: 15.5,
    lineHeight: 24,
    color: colors.muted,
  },
  tips: { marginTop: 24, gap: 12 },
  tip: { flexDirection: 'row', gap: 12 },
  tipNum: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 20, color: colors.ghost },
  tipText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.body,
  },
});
