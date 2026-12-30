import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';

import { EmailField, PasswordField } from '@/components/account-fields';
import { GoogleMark } from '@/components/google-mark';
import { Cta } from '@/components/onboarding/controls';
import { Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { notify } from '@/components/toast';
import { authMessage, codeOf, HELD, MIN_PASSWORD } from '@/lib/account';
import { logins, useAuth } from '@/lib/auth';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** Os botões que aparecem neste aparelho, e como a mensagem de senha errada fala deles. */
const { apple, google } = logins;
const OTHERS = [google.ready && 'o Google', apple.ready && 'a Apple'].filter(Boolean).join(' ou ') || undefined;

type Props = {
  mode: 'criar' | 'entrar';
  color?: string;
  /** Chamado logo antes de falar com o servidor. */
  onSubmit: () => void;
  /** Entrou com o Google ou a Apple, e não havia conta: ela acabou de nascer. */
  onNew?: () => void;
  /** Esqueceu a senha: recebe o e-mail já digitado. Sem isso, o botão não aparece. */
  onForgot?: (email: string) => void;
};

/** E-mail e senha, mais Google e, no iPhone, Apple. Usado em "Entrar" e no fim do onboarding. */
export function AccountForm({ mode, color: given, onSubmit, onNew, onForgot }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const { signIn, signUp, signInWith } = useAuth();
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
      const message = authMessage(codeOf(e), 'entrar', creating ? undefined : OTHERS);
      setError(message);
      // A conta chegou a nascer e a tela já mudou: o aviso aparece por cima.
      if (codeOf(e) === HELD) notify(message);
    } finally {
      setBusy(false);
    }
  };
  const submit = () => run(() => (creating ? signUp(email, password) : signIn(email, password)));

  const enter = (which: keyof typeof logins) =>
    run(async () => {
      if (await signInWith(which)) onNew?.();
    });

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
      {OTHERS && (
        <Reveal index={6} style={styles.form}>
          <Text style={styles.or}>ou</Text>
          {apple.ready && (
            <OtherButton label="Continuar com a Apple" disabled={busy} onPress={() => enter('apple')}>
              <MaterialCommunityIcons name="apple" size={24} color={colors.text} />
            </OtherButton>
          )}
          {google.ready && (
            <OtherButton label="Continuar com o Google" disabled={busy} onPress={() => enter('google')}>
              <GoogleMark size={20} />
            </OtherButton>
          )}
        </Reveal>
      )}
    </View>
  );
}

function OtherButton({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: ReactNode }) {
  const styles = useStyles();
  return (
    <Pressable style={[styles.other, disabled && styles.disabled]} disabled={disabled} onPress={onPress} accessibilityRole="button">
      {children}
      <Text style={styles.otherText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  form: { gap: 12 },
  forgot: { alignSelf: 'flex-end', minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: 6, marginBottom: -12 },
  forgotText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
  or: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  other: {
    minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card,
    flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center',
  },
  otherText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  disabled: { opacity: 0.6 },
}));
