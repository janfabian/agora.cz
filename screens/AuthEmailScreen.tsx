import React, { useState } from 'react';
import { Text, View, TextInput, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen, MonoLabel, PrimaryButton } from '../components/ui';
import { colors, fonts } from '../lib/theme';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthEmail'>;

// 1a — Auth e-mail. Jeden vstup, žádné rozptýlení. Registrace hned (viz CLAUDE.md).
export default function AuthEmailScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');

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
      <PrimaryButton
        label="Poslat kód"
        onPress={() => navigation.navigate('AuthOtp', { email: email || 'jan.novak@email.cz' })}
      />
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
});
