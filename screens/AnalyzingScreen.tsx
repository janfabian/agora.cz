import React, { useEffect, useRef, useState } from 'react';
import { Text, View, Image, Animated, Easing, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { subscribeToJob } from '../lib/jobs';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Analyzing'>;

// 1e — async čekání. Sleduje job přes Realtime; done → Spec, error → chybový stav.
export default function AnalyzingScreen({ navigation, route }: Props) {
  const { jobId, photoUri } = route.params;
  const [error, setError] = useState<string | null>(null);
  const bar = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loopBar = Animated.loop(
      Animated.timing(bar, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    );
    const loopPulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 600, useNativeDriver: true }),
      ]),
    );
    loopBar.start();
    loopPulse.start();

    const unsubscribe = subscribeToJob(jobId, {
      onDone: (spec, lowConfidence, photoPath) => {
        navigation.replace('Spec', { jobId, spec, lowConfidence, photo: photoPath });
      },
      onError: (message) => setError(message),
    });

    return () => {
      unsubscribe();
      loopBar.stop();
      loopPulse.stop();
    };
  }, [jobId, bar, pulse, navigation]);

  const translateX = bar.interpolate({ inputRange: [0, 1], outputRange: ['-100%', '320%'] });

  if (error) {
    return (
      <Screen style={styles.root}>
        <View style={{ height: 72 }} />
        <MonoLabel color={colors.accent} style={{ letterSpacing: 1.6 }}>NEPODAŘILO SE</MonoLabel>
        <Text style={styles.h1}>Zadání se nesestavilo</Text>
        <Text style={styles.note}>{error}</Text>
        <View style={{ flex: 1 }} />
        <PrimaryButton label="Zkusit znovu" onPress={() => navigation.replace('Capture')} />
        <GhostButton label="Zpět na poptávky" color={colors.faint} onPress={() => navigation.navigate('MyRequests')} />
      </Screen>
    );
  }

  return (
    <Screen style={styles.root}>
      <View style={styles.photoRow}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <PhotoPlaceholder style={styles.thumb} />
        )}
        <MonoLabel color={colors.faint}>ANALYZUJI FOTKU</MonoLabel>
      </View>

      <View style={{ height: 64 }} />
      <Text style={styles.h1}>Sestavuji poptávku…</Text>

      <View style={styles.track}>
        <Animated.View style={[styles.bar, { transform: [{ translateX }] }]} />
      </View>

      <View style={styles.steps}>
        <Step done label="Fotka přijata" />
        <Step active pulse={pulse} label="Určuji typ, rozsah a materiál" />
        <Step label="Připravuji otázky pro řemeslníka" />
      </View>

      <Text style={styles.note}>
        Obvykle 10–30 sekund. Můžete telefon odložit, dáme vědět, až bude hotovo.
      </Text>
    </Screen>
  );
}

function Step({ label, done, active, pulse }: { label: string; done?: boolean; active?: boolean; pulse?: Animated.Value }) {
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
  h1: { fontFamily: fonts.sansBold, fontSize: 30, lineHeight: 35, letterSpacing: -0.6, color: colors.ink },
  track: { marginTop: 8, height: 2, backgroundColor: colors.canvas, overflow: 'hidden' },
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
  note: { marginTop: 24, fontFamily: fonts.sans, fontSize: 14, lineHeight: 22, color: colors.faint, maxWidth: 300 },
});
