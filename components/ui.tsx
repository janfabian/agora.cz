import React from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, layout } from '../lib/theme';

/** Bílá obrazovka s bezpečnými okraji. */
export function Screen({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.screenInner, style]}>{children}</View>
    </SafeAreaView>
  );
}

/** Mono mikro-label (KAPITÁLKY, prostrkané). */
export function MonoLabel({
  children,
  color = colors.faint,
  style,
}: {
  children: React.ReactNode;
  color?: string;
  style?: TextStyle;
}) {
  return (
    <Text style={[styles.mono, { color }, style]}>{children}</Text>
  );
}

/** Primární akce — akcentní, 58px, dole u palce. */
export function PrimaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        { backgroundColor: pressed ? colors.accentPressed : colors.accent },
      ]}
    >
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

/** Sekundární akce — text, bez pozadí. */
export function GhostButton({
  label,
  onPress,
  color = colors.muted,
}: {
  label: string;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable onPress={onPress} style={styles.ghost}>
      {({ pressed }) => (
        <Text style={[styles.ghostLabel, { color: pressed ? colors.ink : color }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** Hairline dělič. */
export function Divider({ strong = false }: { strong?: boolean }) {
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: strong ? colors.lineStrong : colors.line,
      }}
    />
  );
}

/** Placeholder fotky (šedý blok). Nahradí se reálným snímkem. */
export function PhotoPlaceholder({
  label,
  style,
}: {
  label?: string;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.photo, style]}>
      {label ? <MonoLabel color={colors.faint}>{label}</MonoLabel> : null}
    </View>
  );
}

/** Řádek zadání (rozsah/materiál) s hairline pod ním. */
export function SpecRow({
  text,
  action,
  dim = false,
}: {
  text: React.ReactNode;
  action?: string;
  dim?: boolean;
}) {
  return (
    <View style={styles.specRow}>
      <Text style={[styles.specText, dim && { color: colors.ghost }]}>{text}</Text>
      {action ? (
        <Text style={styles.specAction}>{action}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenInner: { flex: 1, paddingHorizontal: layout.screenPadH },
  mono: {
    fontFamily: fonts.monoMed,
    fontSize: 10.5,
    letterSpacing: 1.6,
  },
  primary: {
    height: layout.buttonHeight,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontFamily: fonts.sansSemi,
    fontSize: 17,
    color: colors.onAccent,
  },
  ghost: {
    height: layout.secondaryHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostLabel: { fontFamily: fonts.sansMed, fontSize: 15 },
  photo: {
    backgroundColor: colors.photo,
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    padding: 16,
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  specText: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 15.5,
    lineHeight: 22,
    color: colors.ink,
  },
  specAction: {
    fontFamily: fonts.monoSemi,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: colors.accent,
  },
});
