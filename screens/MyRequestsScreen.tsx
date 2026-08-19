import React, { useState } from 'react';
import { Text, View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MonoLabel, PrimaryButton, PhotoPlaceholder } from '../components/ui';
import { colors, fonts, layout } from '../lib/theme';
import { sampleRequests, type RequestListItem } from '../lib/sampleData';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MyRequests'>;

const TABS = [
  { key: 'all', label: 'VŠE 4' },
  { key: 'draft', label: 'KONCEPTY 2' },
  { key: 'sent', label: 'ODESLÁNO 2' },
] as const;

// 1j/1k — seznam poptávek s filtrem; prázdný stav při nulovém počtu.
export default function MyRequestsScreen({ navigation }: Props) {
  const [tab, setTab] = useState<string>('all');
  const items: RequestListItem[] = sampleRequests;

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.pad}>
          <Text style={styles.title}>Moje poptávky</Text>
          <View style={styles.emptyBody}>
            <MonoLabel color={colors.ghost} style={{ letterSpacing: 1.6 }}>
              PRÁZDNO
            </MonoLabel>
            <Text style={styles.emptyH}>
              Zatím tu nic není. První poptávku máte za jednu fotku.
            </Text>
            <Text style={styles.emptySub}>
              Vyfoťte místo, kde se má pracovat. Zadání upravíte, než ho odešlete.
            </Text>
          </View>
          <PrimaryButton
            label="Vyfotit první poptávku"
            onPress={() => navigation.navigate('Capture')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.headerPad}>
        <Text style={styles.title}>Moje poptávky</Text>
        <View style={styles.tabs}>
          {TABS.map((t) => {
            const active = t.key === tab;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)}>
                <Text style={[styles.tab, active && styles.tabActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollPad}
        showsVerticalScrollIndicator={false}
      >
        {items.map((it) => (
          <Pressable key={it.id} style={styles.row}>
            <PhotoPlaceholder style={styles.thumb} />
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle} numberOfLines={2}>
                {it.title}
              </Text>
              <MonoLabel
                color={it.accent ? colors.accent : colors.faint}
                style={styles.rowMeta}
              >
                {it.meta}
              </MonoLabel>
            </View>
          </Pressable>
        ))}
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
  title: {
    fontFamily: fonts.sansBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  tabs: { flexDirection: 'row', gap: 20, marginTop: 20 },
  tab: {
    fontFamily: fonts.monoMed,
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: colors.faint,
    paddingBottom: 8,
  },
  tabActive: {
    color: colors.ink,
    borderBottomWidth: 2,
    borderBottomColor: colors.accent,
  },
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
  rowTitle: {
    fontFamily: fonts.sansMed,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  rowMeta: { marginTop: 6, letterSpacing: 1.4 },
  footer: {
    paddingHorizontal: layout.screenPadH,
    paddingTop: 16,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  emptyBody: { flex: 1, justifyContent: 'center', maxWidth: 300 },
  emptyH: {
    marginTop: 16,
    fontFamily: fonts.sansBold,
    fontSize: 22,
    lineHeight: 30,
    letterSpacing: -0.2,
    color: colors.ink,
  },
  emptySub: {
    marginTop: 12,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 23,
    color: colors.muted,
  },
});
