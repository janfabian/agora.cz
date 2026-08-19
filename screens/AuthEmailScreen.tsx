import React, { useState } from 'react';
import { Text, View, TextInput, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthEmail'>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 1a — Auth e-mail. Jeden vstup, žádné rozptýlení. Registrace hned (viz CLAUDE.md).
export default function AuthEmailScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError('Zadejte platný e-mail.');
      return;
    }
    setError(null);
    setSending(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: value,
      options: { shouldCreateUser: true },
    });
    setSending(false);
    if (err) {
      setError(err.message);
      return;
    }
    navigation.navigate('AuthOtp', { email: value });
  }

  return (
    <Screen style={styles.root}>
      <MonoLabel color={colors.ink} style={styles.brand}>
        AGORA
      </MonoLabel>

      <View style={{ height: 88 }} />
      <Text style={styles.h1}>Vytvořte si účet</Text>
      <Text style={styles.sub}>
        Zadejte e-mail. Pošleme vám šestimístný kód, žádné heslo.
      </Text>

      <View style={styles.field}>
        <MonoLabel style={styles.fieldLabel}>E-MAIL</MonoLabel>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="jan.novak@email.cz"
          placeholderTextColor={colors.ghost}
          autoCapitalize="none"
          keyboardType="email-address"
          autoFocus
          style={styles.input}
        />
      </View>

      <View style={{ flex: 1 }} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton label={sending ? 'Posílám…' : 'Poslat kód'} onPress={sending ? undefined : sendCode} />
      <Text style={styles.terms}>Pokračováním souhlasíte s podmínkami.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: 32 },
  brand: { letterSpacing: 2.4 },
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
    maxWidth: 300,
  },
  field: { marginTop: 44 },
  fieldLabel: { letterSpacing: 1.6 },
  input: {
    marginTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
    fontFamily: fonts.sans,
    fontSize: 20,
    color: colors.ink,
  },
  terms: {
    marginTop: 18,
    textAlign: 'center',
    fontFamily: fonts.sans,
    fontSize: 12.5,
    color: colors.faint,
  },
  error: {
    marginBottom: 12,
    fontFamily: fonts.sansMed,
    fontSize: 13.5,
    color: colors.accent,
  },
});
