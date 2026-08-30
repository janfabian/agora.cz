import React, { useState } from 'react';
import {
  Text,
  View,
  Image,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton, GhostButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { takePhoto, pickPhoto, type CompressedPhoto } from '../lib/photo';
import { createJob } from '../lib/jobs';
import { getJobLocation } from '../lib/location';
import { isValidUserText, USER_TEXT_MAX } from '../lib/specEdit';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Capture'>;

// 1c/1d — Capture. Reálné focení → náhled + povinný popis → upload + AI job.
export default function CaptureScreen({ navigation }: Props) {
  const [photo, setPhoto] = useState<CompressedPhoto | null>(null);
  const [userText, setUserText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textValid = isValidUserText(userText);

  async function acquire(source: 'camera' | 'gallery') {
    setError(null);
    try {
      const result = source === 'camera' ? await takePhoto() : await pickPhoto();
      if (result) setPhoto(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fotku se nepodařilo načíst.');
    }
  }

  function reshoot() {
    setPhoto(null);
    setUserText('');
    setError(null);
  }

  async function submit() {
    if (!photo || !textValid) return;
    setBusy(true);
    setError(null);
    try {
      // Poloha best-effort — oddělená od focení, nikdy neblokuje (null při odmítnutí).
      const coords = await getJobLocation();
      const jobId = await createJob(photo.base64, userText, coords);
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

  // Náhled fotky + povinný popis vlastními slovy.
  return (
    <Screen style={styles.previewRoot}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.previewScroll} keyboardShouldPersistTaps="handled">
          <Image source={{ uri: photo.uri }} style={styles.hero} resizeMode="cover" />

          <View style={styles.previewBody}>
            <View style={styles.labelRow}>
              <MonoLabel>POPIŠTE, CO POTŘEBUJETE</MonoLabel>
              <Text style={styles.counter}>{userText.trim().length}/{USER_TEXT_MAX}</Text>
            </View>
            <TextInput
              value={userText}
              onChangeText={setUserText}
              placeholder="Např. rozbitý odpad pod umyvadlem, teče to"
              placeholderTextColor={colors.ghost}
              multiline
              maxLength={USER_TEXT_MAX}
              style={styles.textInput}
            />
            <Text style={styles.previewHint}>
              Pár slov vlastními slovy pomůže AI líp pochopit zadání.
            </Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {busy ? (
              <View style={styles.busy}>
                <ActivityIndicator color={colors.accent} />
                <Text style={styles.busyText}>Odesílám…</Text>
              </View>
            ) : (
              <>
                <PrimaryButton label="Vytvořit poptávku" onPress={textValid ? submit : undefined} />
                {!textValid ? (
                  <Text style={styles.hintUnder}>Napište aspoň pár slov (min. 3 znaky).</Text>
                ) : null}
                <GhostButton label="Vyfotit znovu" onPress={reshoot} />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  previewScroll: { flexGrow: 1, paddingBottom: 24 },
  hero: { width: '100%', height: 300, backgroundColor: colors.photo },
  previewBody: { paddingHorizontal: 28, paddingTop: 22 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  counter: { fontFamily: fonts.mono, fontSize: 11, color: colors.faint },
  textInput: {
    marginTop: 10,
    minHeight: 72,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
    fontFamily: fonts.sans,
    fontSize: 17,
    lineHeight: 24,
    color: colors.ink,
    textAlignVertical: 'top',
  },
  previewHint: { marginTop: 12, marginBottom: 18, fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: colors.muted },
  hintUnder: { marginTop: 10, textAlign: 'center', fontFamily: fonts.sans, fontSize: 12.5, color: colors.faint },
  busy: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  busyText: { fontFamily: fonts.sansMed, fontSize: 15, color: colors.muted },
});
