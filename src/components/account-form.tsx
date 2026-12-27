import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { FirebaseError } from 'firebase/app';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { useAuth } from '@/lib/auth';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

const ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/email-already-in-use': 'Esse e-mail já tem conta. Volte ao início e toque em "Já tenho conta".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/network-request-failed': 'Sem internet. Tente de novo.',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere os pop-ups e tente de novo.',
};

/** A pessoa desistiu do login com Google: não é erro. */
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

type Props = {
  mode: 'criar' | 'entrar';
  color?: string;
  /** Chamado logo antes de falar com o servidor. */
  onSubmit: () => void;
};

/** E-mail e senha, mais Google no navegador. Usado em "Entrar" e no fim do onboarding. */
export function AccountForm({ mode, color: given, onSubmit }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState<'email' | 'senha' | null>(null);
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
      if (e instanceof FirebaseError && CANCELLED.includes(e.code)) return;
      setError((e instanceof FirebaseError && ERRORS[e.code]) || 'Não deu certo. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };
  const submit = () => run(() => (creating ? signUp(email, password) : signIn(email, password)));

  return (
    <View style={styles.form}>
      <Reveal index={3}>
        <TextInput
          style={[styles.input, { borderColor: focused === 'email' ? color : colors.cardBorder }]}
          placeholder="E-mail"
          accessibilityLabel="E-mail"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="next"
          value={email}
          onChangeText={setEmail}
          onFocus={() => setFocused('email')}
          onBlur={() => setFocused(null)}
          onSubmitEditing={() => passwordInput.current?.focus()}
        />
      </Reveal>
      <Reveal index={4}>
        <View style={[styles.input, styles.password, { borderColor: focused === 'senha' ? color : colors.cardBorder }]}>
          <TextInput
            ref={passwordInput}
            style={styles.passwordInput}
            placeholder={creating ? 'Senha (6 caracteres ou mais)' : 'Senha'}
            accessibilityLabel="Senha"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setFocused('senha')}
            onBlur={() => setFocused(null)}
            onSubmitEditing={() => filled && !busy && submit()}
          />
          <Pressable style={styles.eye} onPress={() => setVisible((v) => !v)} accessibilityRole="button" accessibilityLabel={visible ? 'Esconder senha' : 'Mostrar senha'}>
            <MaterialCommunityIcons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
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
  input: {
    minHeight: 54, borderRadius: 16, borderWidth: 1.5, backgroundColor: colors.card, paddingHorizontal: 16,
    fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0,
  },
  password: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 },
  passwordInput: { flex: 1, minHeight: 50, fontFamily: fonts.body, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  eye: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
  or: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  google: {
    minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card,
    flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center',
  },
  googleText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  disabled: { opacity: 0.6 },
}));
