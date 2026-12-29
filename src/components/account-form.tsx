import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { FirebaseError } from 'firebase/app';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { EmailField, PasswordField } from '@/components/account-fields';
import { Cta } from '@/components/onboarding/controls';
import { Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { authMessage, isCancelled, MIN_PASSWORD } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

type Props = {
  mode: 'criar' | 'entrar';
  color?: string;
  /** Chamado logo antes de falar com o servidor. */
  onSubmit: () => void;
  /** Esqueceu a senha: recebe o e-mail já digitado. Sem isso, o botão não aparece. */
  onForgot?: (email: string) => void;
};

/** E-mail e senha, mais Google no navegador. Usado em "Entrar" e no fim do onboarding. */
export function AccountForm({ mode, color: given, onSubmit, onForgot }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const creating = mode === 'criar';
  const filled = email.trim().length > 0 && password.length > 0;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    onSubmit();
    try {
      await action();
    } catch (e) {
      const code = e instanceof FirebaseError ? e.code : undefined;
      if (!isCancelled(code)) setError(authMessage(code, 'entrar'));
    } finally {
      setBusy(false);
    }
  };
  const submit = () => run(() => (creating ? signUp(email, password) : signIn(email, password)));

  return (
    <View style={styles.form}>
      <Reveal index={3}>
        <EmailField color={color} value={email} onChangeText={setEmail} returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
      </Reveal>
      <Reveal index={4}>
        <PasswordField
          ref={passwordInput} color={color} label="Senha" fresh={creating} hint={creating ? `${MIN_PASSWORD} caracteres ou mais` : undefined}
          value={password} onChangeText={setPassword} onSubmitEditing={() => filled && !busy && submit()}
        />
        {onForgot && (
          <Pressable style={styles.forgot} onPress={() => onForgot(email.trim())} disabled={busy} accessibilityRole="button">
            <Text style={[styles.forgotText, { color }]}>Esqueci minha senha</Text>
          </Pressable>
        )}
      </Reveal>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      <Reveal index={5}>
        <Cta label={creating ? 'Criar minha conta' : 'Entrar'} color={color} disabled={!filled} busy={busy} onPress={submit} />
      </Reveal>
      {/* No celular, o Google precisa de biblioteca nativa e, no iPhone, vem junto com a Apple (etapa 6). */}
      {Platform.OS === 'web' && (
        <Reveal index={6} style={styles.form}>
          <Text style={styles.or}>ou</Text>
          <Pressable style={[styles.google, busy && styles.disabled]} disabled={busy} onPress={() => run(signInWithGoogle)} accessibilityRole="button">
            <MaterialCommunityIcons name="google" size={20} color={colors.text} />
            <Text style={styles.googleText}>Continuar com Google</Text>
          </Pressable>
        </Reveal>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  form: { gap: 12 },
  forgot: { alignSelf: 'flex-end', minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: 6, marginBottom: -12 },
  forgotText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
  or: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  google: {
    minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card,
    flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center',
  },
  googleText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  disabled: { opacity: 0.6 },
}));
