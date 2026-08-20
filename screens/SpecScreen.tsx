import React, { useState } from 'react';
import { Text, View, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MonoLabel, PrimaryButton, SpecRow } from '../components/ui';
import { JobPhoto } from '../components/JobPhoto';
import { colors, fonts, layout } from '../lib/theme';
import { saveSpec } from '../lib/jobs';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Spec'>;

// 1g/1h — výsledek AI. Editovatelné zadání; při nízké jistotě jasně odlišit
// „AI si nebyla jistá" a doplňovaná místa. Nikdy nepředstírat hotový fakt.
export default function SpecScreen({ navigation, route }: Props) {
  const { jobId, spec, lowConfidence, photo } = route.params;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      // MVP: ukládáme zobrazený spec s confidence='ok' (uživatel ho odsouhlasil).
      await saveSpec(jobId, { ...spec, confidence: 'ok' });
      navigation.reset({ index: 0, routes: [{ name: 'MyRequests' }] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Uložení se nezdařilo.');
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <MonoLabel style={{ letterSpacing: 1.6 }}>KONCEPT · 19. 8.</MonoLabel>
        <Text style={styles.dots}>···</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {lowConfidence ? (
          <View style={styles.banner}>
            <MonoLabel color={colors.accent} style={styles.bannerLabel}>
              AI SI NEBYLA JISTÁ · 2 MÍSTA
            </MonoLabel>
            <Text style={styles.bannerText}>
              Z fotky nešlo určit rozměry ani stav rozvodů. Doplňte je ručně —
              řemeslník podle nich počítá cenu.
            </Text>
          </View>
        ) : (
          <View style={styles.photoRow}>
            <JobPhoto path={photo} style={styles.thumb} />
            <MonoLabel>1 FOTKA</MonoLabel>
          </View>
        )}

        <Text style={styles.h1}>{spec.workType}</Text>
        {!lowConfidence ? (
          <Text style={styles.sub}>
            Byt 3+1, koupelna cca 4,5 m². Klepnutím upravíte kterýkoli řádek.
          </Text>
        ) : null}

        <MonoLabel style={styles.section}>ROZSAH</MonoLabel>
        <View>
          {spec.scope.map((line, i) => {
            const needsInput = lowConfidence && line.trim().endsWith('?');
            return (
              <SpecRow
                key={i}
                text={line}
                action={needsInput ? 'DOPLNIT' : undefined}
              />
            );
          })}
        </View>

        {spec.materials.length > 0 && (
          <>
            <MonoLabel style={styles.section}>MATERIÁL</MonoLabel>
            <View>
              {spec.materials.map((line, i) => (
                <SpecRow key={i} text={line} />
              ))}
            </View>
          </>
        )}

        {lowConfidence && spec.openQuestions.length > 0 && (
          <>
            <MonoLabel style={styles.section}>OTÁZKY PRO ŘEMESLNÍKA</MonoLabel>
            <View>
              {spec.openQuestions.map((q, i) => (
                <SpecRow key={i} text={q} />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {busy ? (
          <View style={styles.busy}><ActivityIndicator color={colors.accent} /></View>
        ) : (
          <PrimaryButton label="Uložit poptávku" onPress={save} />
        )}
        {lowConfidence && !busy ? (
          <Text style={styles.footNote}>Uložit můžete i s nedoplněnými místy.</Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadH,
    paddingTop: 8,
  },
  dots: { fontFamily: fonts.sans, fontSize: 20, color: colors.faint },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: layout.screenPadH, paddingBottom: 24 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 22 },
  thumb: { width: 44, height: 44 },
  banner: {
    marginTop: 22,
    paddingVertical: 16,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  bannerLabel: { fontFamily: fonts.monoSemi, letterSpacing: 1.6 },
  bannerText: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.body,
  },
  h1: {
    marginTop: 20,
    fontFamily: fonts.sansBold,
    fontSize: 29,
    lineHeight: 33,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  sub: {
    marginTop: 10,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.faint,
  },
  section: {
    marginTop: 28,
    marginBottom: 6,
    letterSpacing: 1.6,
  },
  footer: {
    paddingHorizontal: layout.screenPadH,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
  },
  footNote: {
    marginTop: 12,
    textAlign: 'center',
    fontFamily: fonts.sans,
    fontSize: 12.5,
    color: colors.faint,
  },
  busy: { height: layout.buttonHeight, alignItems: 'center', justifyContent: 'center' },
  errorText: {
    marginBottom: 12,
    textAlign: 'center',
    fontFamily: fonts.sansMed,
    fontSize: 13.5,
    color: colors.accent,
  },
});
