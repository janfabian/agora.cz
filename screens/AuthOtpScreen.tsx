import React, { useRef, useState } from 'react';
import { Text, View, TextInput, Pressable, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthOtp'>;

const LEN = 6;

// 1b — OTP kód. Šest políček. Po vyplnění ověří přes Supabase; úspěch = session
// listener v AuthProvider přepne na přihlášený stack (žádná ruční navigace).
export default function AuthOtpScreen({ navigation, route }: Props) {
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  function onChange(next: string) {
    if (verifying) return;
    const digits = next.replace(/\D/g, '').slice(0, LEN);
    setCode(digits);
    setError(null);
    if (digits.length === LEN) {
      void verify(digits);
    }
  }

  async function verify(token: string) {
    setVerifying(true);
    const { error: err } = await supabase.auth.verifyOtp({
      email: route.params.email,
      token,
      type: 'email',
    });
    setVerifying(false);
    if (err) {
      setError('Kód nesedí nebo vypršel. Zkuste to znovu.');
      setCode('');
    }
    // úspěch: onAuthStateChange přepne stack automaticky
  }

  return (
    <Screen style={styles.root}>
      <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
        <Text style={styles.back}>←</Text>
      </Pressable>

      <View style={{ height: 52 }} />
      <Text style={styles.h1}>Zadejte kód</Text>
      <Text style={styles.sub}>
        Poslali jsme ho na <Text style={{ color: colors.ink }}>{route.params.email}</Text>.
      </Text>

      <Pressable onPress={() => inputRef.current?.focus()} style={styles.cells}>
        {Array.from({ length: LEN }).map((_, i) => {
          const char = code[i];
          const active = i === code.length;
          return (
            <View
              key={i}
              style={[
                styles.cell,
                { borderBottomColor: char || active ? colors.ink : colors.lineStrong },
                active && { borderBottomColor: colors.accent },
              ]}
            >
              <Text style={styles.cellText}>{char ?? ''}</Text>
            </View>
          );
        })}
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.resend}>
        {verifying ? 'Ověřuji…' : 'Poslat znovu za 0:42'}
      </Text>

      <TextInput
        ref={inputRef}
        value={code}
        onChangeText={onChange}
        keyboardType="number-pad"
        autoFocus
        maxLength={LEN}
        style={styles.hiddenInput}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 24 },
  back: { fontFamily: fonts.sans, fontSize: 22, color: colors.ink },
  h1: {
    fontFamily: fonts.sansBold,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  sub: {
    marginTop: 14,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 25,
    color: colors.muted,
    maxWidth: 310,
  },
  cells: { flexDirection: 'row', gap: 10, marginTop: 40 },
  cell: {
    flex: 1,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
  },
  cellText: { fontFamily: fonts.monoMed, fontSize: 26, color: colors.ink },
  resend: {
    marginTop: 22,
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.faint,
  },
  error: {
    marginTop: 20,
    fontFamily: fonts.sansMed,
    fontSize: 13.5,
    color: colors.accent,
  },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
});
