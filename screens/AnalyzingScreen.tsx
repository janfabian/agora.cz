import React, { useEffect, useRef } from 'react';
import { Text, View, Animated, Easing, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { sampleSpec } from '../lib/sampleData';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Analyzing'>;

// 1e — async čekání 10-30 s. Čitelný postup po krocích, ne zamrzlá obrazovka.
// V prototypu po ~2,6 s přejde na Zadání; v reálu čeká na Supabase Realtime (T2/T4).
export default function AnalyzingScreen({ navigation }: Props) {
  const bar = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(bar, {
        toValue: 1,
        duration: 1800,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 600, useNativeDriver: true }),
      ])
    ).start();

    const t = setTimeout(() => {
      navigation.replace('Spec', { spec: sampleSpec });
    }, 2600);
    return () => clearTimeout(t);
  }, [bar, pulse, navigation]);

  const translateX = bar.interpolate({ inputRange: [0, 1], outputRange: ['-100%', '320%'] });

  return (
    <Screen style={styles.root}>
      <View style={styles.photoRow}>
        <PhotoPlaceholder style={styles.thumb} />
        <MonoLabel color={colors.faint}>FOTO — ROZBITÁ{'\n'}KOUPELNA</MonoLabel>
      </View>

      <View style={{ height: 64 }} />
      <Text style={styles.h1}>Sestavuji poptávku…</Text>

      <View style={styles.track}>
        <Animated.View style={[styles.bar, { transform: [{ translateX }] }]} />
      </View>

      <View style={styles.steps}>
        <Step done label="Rozpoznán typ práce" />
        <Step active pulse={pulse} label="Určuji rozsah a materiál" />
        <Step label="Připravuji otázky pro řemeslníka" />
      </View>

      <Text style={styles.note}>
        Obvykle 10–30 sekund. Můžete telefon odložit, dáme vědět, až bude hotovo.
      </Text>

      <View style={{ flex: 1 }} />
      <GhostButton
        label="Zrušit"
        color={colors.faint}
        onPress={() => navigation.goBack()}
      />
    </Screen>
  );
}

function Step({
  label,
  done,
  active,
  pulse,
}: {
  label: string;
  done?: boolean;
  active?: boolean;
  pulse?: Animated.Value;
}) {
  return (
    <View style={styles.step}>
      {done ? (
        <Text style={styles.check}>✓</Text>
      ) : active ? (
        <Animated.View style={[styles.dot, { backgroundColor: colors.accent, opacity: pulse }]} />
      ) : (
        <View style={[styles.dot, { backgroundColor: colors.lineStrong }]} />
      )}
      <Text
        style={[
          styles.stepLabel,
          done && { color: colors.ink },
          active && { color: colors.ink, fontFamily: fonts.sansMed },
          !done && !active && { color: colors.ghost },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 24 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 56, height: 56 },
  h1: {
    fontFamily: fonts.sansBold,
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  track: {
    marginTop: 8,
    height: 2,
    backgroundColor: colors.canvas,
    overflow: 'hidden',
  },
  bar: { width: '30%', height: 2, backgroundColor: colors.accent },
  steps: { marginTop: 36 },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  check: { fontFamily: fonts.monoMed, fontSize: 12, color: colors.ink, width: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  stepLabel: { fontFamily: fonts.sans, fontSize: 15 },
  note: {
    marginTop: 24,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 22,
    color: colors.faint,
    maxWidth: 300,
  },
});
