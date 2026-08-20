import React, { useCallback, useState } from 'react';
import { Text, View, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MonoLabel, PrimaryButton } from '../components/ui';
import { JobPhoto } from '../components/JobPhoto';
import { colors, fonts, layout } from '../lib/theme';
import { listMyJobs } from '../lib/jobs';
import type { JobRequest, AiSpec } from '../lib/types';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MyRequests'>;

type TabKey = 'all' | 'draft' | 'sent';

function specOf(job: JobRequest): AiSpec | null {
  return job.edited_spec ?? job.ai_spec ?? null;
}

function titleOf(job: JobRequest): string {
  const s = specOf(job);
  if (s?.workType) return s.workType;
  if (job.status === 'error') return 'Nepodařilo se přečíst';
  return 'Zpracovává se…';
}

function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()}. ${d.getMonth() + 1}.`;
}

function metaOf(job: JobRequest): { text: string; accent: boolean } {
  switch (job.status) {
    case 'pending':
    case 'processing':
      return { text: 'ZPRACOVÁVÁ SE', accent: true };
    case 'error':
      return { text: 'CHYBA · PŘIFOŤTE ZNOVU', accent: true };
    case 'submitted':
      return { text: `ODESLÁNO · ${shortDate(job.created_at)}`, accent: false };
    case 'draft':
    case 'done':
    default:
      return { text: `KONCEPT · ${shortDate(job.created_at)}`, accent: false };
  }
}

function inTab(job: JobRequest, tab: TabKey): boolean {
  if (tab === 'all') return true;
  if (tab === 'sent') return job.status === 'submitted';
  return job.status !== 'submitted'; // draft = vše ostatní
}

// 1j/1k — seznam reálných poptávek uživatele; prázdný stav při nule.
export default function MyRequestsScreen({ navigation }: Props) {
  const [jobs, setJobs] = useState<JobRequest[] | null>(null);
  const [tab, setTab] = useState<TabKey>('all');
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listMyJobs()
        .then((data) => active && setJobs(data))
        .catch(() => active && setError('Poptávky se nepodařilo načíst.'));
      return () => {
        active = false;
      };
    }, []),
  );

  function open(job: JobRequest) {
    if (job.status === 'processing' || job.status === 'pending') {
      navigation.navigate('Analyzing', { jobId: job.id });
      return;
    }
    const spec = specOf(job);
    if (spec) {
      navigation.navigate('Spec', {
        jobId: job.id,
        spec,
        lowConfidence: spec.confidence === 'low',
        photo: job.photos?.[0],
      });
    }
  }

  // Loading
  if (jobs === null) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.headerPad}>
          <Text style={styles.title}>Moje poptávky</Text>
        </View>
        <View style={styles.center}>
          {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.accent} />}
        </View>
      </SafeAreaView>
    );
  }

  // Prázdný stav
  if (jobs.length === 0) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.pad}>
          <Text style={styles.title}>Moje poptávky</Text>
          <View style={styles.emptyBody}>
            <MonoLabel color={colors.ghost} style={{ letterSpacing: 1.6 }}>PRÁZDNO</MonoLabel>
            <Text style={styles.emptyH}>Zatím tu nic není. První poptávku máte za jednu fotku.</Text>
            <Text style={styles.emptySub}>Vyfoťte místo, kde se má pracovat. Zadání upravíte, než ho odešlete.</Text>
          </View>
          <PrimaryButton label="Vyfotit první poptávku" onPress={() => navigation.navigate('Capture')} />
        </View>
      </SafeAreaView>
    );
  }

  const draftCount = jobs.filter((j) => j.status !== 'submitted').length;
  const sentCount = jobs.filter((j) => j.status === 'submitted').length;
  const tabs: { key: TabKey; label: string }[] = [
    { key: 'all', label: `VŠE ${jobs.length}` },
    { key: 'draft', label: `KONCEPTY ${draftCount}` },
    { key: 'sent', label: `ODESLÁNO ${sentCount}` },
  ];
  const visible = jobs.filter((j) => inTab(j, tab));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.headerPad}>
        <Text style={styles.title}>Moje poptávky</Text>
        <View style={styles.tabs}>
          {tabs.map((t) => (
            <Pressable key={t.key} onPress={() => setTab(t.key)}>
              <Text style={[styles.tab, t.key === tab && styles.tabActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollPad} showsVerticalScrollIndicator={false}>
        {visible.map((job) => {
          const meta = metaOf(job);
          return (
            <Pressable key={job.id} style={styles.row} onPress={() => open(job)}>
              <JobPhoto path={job.photos?.[0]} style={styles.thumb} />
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={2}>{titleOf(job)}</Text>
                <MonoLabel color={meta.accent ? colors.accent : colors.faint} style={styles.rowMeta}>
                  {meta.text}
                </MonoLabel>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label="Vyfotit novou" onPress={() => navigation.navigate('Capture')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pad: { flex: 1, paddingHorizontal: layout.screenPadH, paddingTop: 8 },
  headerPad: { paddingHorizontal: layout.screenPadH, paddingTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.sansBold, fontSize: 32, lineHeight: 36, letterSpacing: -0.6, color: colors.ink },
  tabs: { flexDirection: 'row', gap: 20, marginTop: 20 },
  tab: { fontFamily: fonts.monoMed, fontSize: 10.5, letterSpacing: 1.4, color: colors.faint, paddingBottom: 8 },
  tabActive: { color: colors.ink, borderBottomWidth: 2, borderBottomColor: colors.accent },
  scroll: { flex: 1 },
  scrollPad: { paddingHorizontal: layout.screenPadH },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  thumb: { width: 56, height: 56 },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: fonts.sansMed, fontSize: 16, lineHeight: 22, color: colors.ink },
  rowMeta: { marginTop: 6, letterSpacing: 1.4 },
  footer: {
    paddingHorizontal: layout.screenPadH,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  error: { fontFamily: fonts.sansMed, fontSize: 14, color: colors.accent },
  emptyBody: { flex: 1, justifyContent: 'center', maxWidth: 300 },
  emptyH: { marginTop: 16, fontFamily: fonts.sansBold, fontSize: 22, lineHeight: 30, letterSpacing: -0.2, color: colors.ink },
  emptySub: { marginTop: 12, fontFamily: fonts.sans, fontSize: 15, lineHeight: 23, color: colors.muted },
});
