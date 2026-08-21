import React, { useState } from 'react';
import {
  Text,
  View,
  TextInput,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MonoLabel, PrimaryButton } from '../components/ui';
import { JobPhoto } from '../components/JobPhoto';
import { colors, fonts, layout } from '../lib/theme';
import { saveSpec } from '../lib/jobs';
import {
  setWorkType,
  editLine,
  addLine,
  removeLine,
  canSave,
  cleanForSave,
  type ListField,
} from '../lib/specEdit';
import type { AiSpec } from '../lib/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Spec'>;

// 1g/1h/1i — výsledek AI, PLNĚ editovatelný. Všechny sekce vždy vidět (i prázdné),
// každý řádek jde upravit/smazat/přidat. Nízká jistota → jasně odlišena.
export default function SpecScreen({ navigation, route }: Props) {
  const { jobId, spec: initialSpec, lowConfidence, photo } = route.params;
  const [spec, setSpec] = useState<AiSpec>(initialSpec);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const check = canSave(spec);
    if (!check.ok) {
      setError(check.reason);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveSpec(jobId, cleanForSave(spec));
      navigation.reset({ index: 0, routes: [{ name: 'MyRequests' }] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Uložení se nezdařilo.');
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <MonoLabel style={{ letterSpacing: 1.6 }}>KONCEPT</MonoLabel>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {lowConfidence ? (
            <View style={styles.banner}>
              <MonoLabel color={colors.accent} style={styles.bannerLabel}>AI SI NEBYLA JISTÁ</MonoLabel>
              <Text style={styles.bannerText}>
                Z fotky nešlo vše bezpečně určit. Projděte a doplňte řádky ručně —
                řemeslník podle nich počítá cenu.
              </Text>
            </View>
          ) : (
            <View style={styles.photoRow}>
              <JobPhoto path={photo} style={styles.thumb} />
              <MonoLabel>1 FOTKA</MonoLabel>
            </View>
          )}

          <MonoLabel style={styles.section}>TYP PRÁCE</MonoLabel>
          <TextInput
            value={spec.workType}
            onChangeText={(v) => setSpec((s) => setWorkType(s, v))}
            placeholder="Např. Výměna obkladů koupelny"
            placeholderTextColor={colors.ghost}
            multiline
            style={styles.workType}
          />

          <EditableSection label="ROZSAH" field="scope" spec={spec} setSpec={setSpec} />
          <EditableSection label="MATERIÁL" field="materials" spec={spec} setSpec={setSpec} />
          <EditableSection label="OTÁZKY PRO ŘEMESLNÍKA" field="openQuestions" spec={spec} setSpec={setSpec} />

          <View style={{ height: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {busy ? (
          <View style={styles.busy}><ActivityIndicator color={colors.accent} /></View>
        ) : (
          <PrimaryButton label="Uložit poptávku" onPress={save} />
        )}
      </View>
    </SafeAreaView>
  );
}

function EditableSection({
  label,
  field,
  spec,
  setSpec,
}: {
  label: string;
  field: ListField;
  spec: AiSpec;
  setSpec: React.Dispatch<React.SetStateAction<AiSpec>>;
}) {
  const lines = spec[field];
  return (
    <View>
      <MonoLabel style={styles.section}>{label}</MonoLabel>
      {lines.map((line, i) => (
        <View key={i} style={styles.rowEdit}>
          <TextInput
            value={line}
            onChangeText={(v) => setSpec((s) => editLine(s, field, i, v))}
            placeholder="Napište řádek…"
            placeholderTextColor={colors.ghost}
            multiline
            style={styles.lineInput}
          />
          <Pressable onPress={() => setSpec((s) => removeLine(s, field, i))} hitSlop={10} style={styles.remove}>
            <Text style={styles.removeIcon}>×</Text>
          </Pressable>
        </View>
      ))}
      <Pressable onPress={() => setSpec((s) => addLine(s, field))} hitSlop={8} style={styles.addBtn}>
        <Text style={styles.addText}>+ přidat řádek</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: layout.screenPadH, paddingTop: 8, paddingBottom: 4 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: layout.screenPadH, paddingBottom: 24 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  thumb: { width: 44, height: 44 },
  banner: {
    marginTop: 18,
    paddingVertical: 16,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  bannerLabel: { fontFamily: fonts.monoSemi, letterSpacing: 1.6 },
  bannerText: { marginTop: 10, fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 22, color: colors.body },
  section: { marginTop: 26, marginBottom: 6, letterSpacing: 1.6 },
  workType: {
    fontFamily: fonts.sansBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
    color: colors.ink,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    textAlignVertical: 'top',
  },
  rowEdit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  lineInput: {
    flex: 1,
    paddingVertical: 14,
    fontFamily: fonts.sans,
    fontSize: 15.5,
    lineHeight: 22,
    color: colors.ink,
    textAlignVertical: 'top',
  },
  remove: { paddingTop: 12, paddingLeft: 4 },
  removeIcon: { fontFamily: fonts.sans, fontSize: 22, color: colors.ghost },
  addBtn: { paddingVertical: 12 },
  addText: { fontFamily: fonts.monoMed, fontSize: 11, letterSpacing: 1, color: colors.accent },
  footer: {
    paddingHorizontal: layout.screenPadH,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
  },
  busy: { height: layout.buttonHeight, alignItems: 'center', justifyContent: 'center' },
  errorText: { marginBottom: 12, textAlign: 'center', fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.accent },
});
