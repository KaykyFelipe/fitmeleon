import { FirebaseError } from 'firebase/app';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';

import { useAuth } from '@/lib/auth';
import { colors, fonts, MIN_TOUCH } from '@/theme';

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/email-already-in-use': 'Esse e-mail já tem conta. Use "Entrar".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/network-request-failed': 'Sem internet. Tente de novo.',
};

/**
 * Acesso simples para testes. Não é a tela de login desenhada (v6 e v7), que volta na etapa 6.
 */
export default function AcessoTesteScreen() {
  const { signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: typeof signIn) => {
    setBusy(true);
    setError(null);
    try {
      await action(email, password);
    } catch (e) {
      setError((e instanceof FirebaseError && ERRORS[e.code]) || 'Não deu certo. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.form}>
        <Image
          source={require('@/assets/brand/fitmeleon-logotipo-branco.png')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Fitmeleon"
        />
        <Text style={styles.badge}>Acesso de teste</Text>
        <TextInput
          style={styles.input}
          placeholder="E-mail"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable
          style={[styles.primary, busy && styles.disabled]}
          disabled={busy}
          onPress={() => run(signIn)}
          accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.onColor} /> : <Text style={styles.primaryText}>Entrar</Text>}
        </Pressable>
        <Pressable style={styles.secondary} disabled={busy} onPress={() => run(signUp)} accessibilityRole="button">
          <Text style={styles.secondaryText}>Criar conta de teste</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center' },
  form: { paddingHorizontal: 24, gap: 12 },
  logo: { width: 220, height: 30, alignSelf: 'center', marginBottom: 8 },
  badge: {
    alignSelf: 'center',
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  error: { fontFamily: fonts.body, fontSize: 14, color: '#ff5140' },
  primary: {
    minHeight: 48,
    borderRadius: 24,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  disabled: { opacity: 0.6 },
  primaryText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
  secondary: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
});
