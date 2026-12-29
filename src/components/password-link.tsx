import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { FirebaseError } from 'firebase/app';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TextButton } from '@/components/onboarding/controls';
import { authMessage, resendWait } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { useNow } from '@/lib/now';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** O link que cria uma senha nova: manda, conta o tempo até poder mandar outro e guarda o erro. */
export function usePasswordLink() {
  const { sendPasswordLink } = useAuth();
  const [sent, setSent] = useState<{ email: string; at: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async (email: string) => {
    setBusy(true);
    setError(null);
    try {
      await sendPasswordLink(email);
      setSent({ email: email.trim(), at: Date.now() });
    } catch (e) {
      setError(authMessage(e instanceof FirebaseError ? e.code : undefined, 'recuperar'));
    } finally {
      setBusy(false);
    }
  };
  return { sent, busy, error, send, fail: setError };
}

/** Depois de mandar. `known` é a própria conta aberta: aí o app sabe que ela existe. */
export function LinkSent({ link, known = false }: { link: ReturnType<typeof usePasswordLink>; known?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { sent, busy, error, send } = link;
  const now = useNow(sent ? 1000 : null);
  if (!sent) return null;
  const wait = resendWait(sent.at, now);
  return (
    <View style={styles.box}>
      <View style={styles.badge}>
        <MaterialCommunityIcons name="email-fast-outline" size={34} color={colors.action} />
      </View>
      <Text style={styles.title} accessibilityRole="header" accessibilityLiveRegion="polite">
        Veja seu e-mail
      </Text>
      <Text style={styles.text}>
        {known ? 'O link para criar a senha nova foi para ' : 'Se houver uma conta com '}
        <Text style={styles.strong}>{sent.email}</Text>
        {known ? '. Pode levar alguns minutos.' : ', o link para criar uma senha nova chega em alguns minutos.'}
      </Text>
      <Text style={styles.text}>Não chegou? Olhe também o spam e o lixo eletrônico.{known ? ' Depois de criar a senha, o app pede para entrar de novo.' : ''}</Text>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      {wait > 0 ? (
        <Text style={[styles.text, styles.wait]}>Enviar de novo em {wait} s</Text>
      ) : (
        <TextButton label={busy ? 'Enviando…' : 'Enviar de novo'} disabled={busy} onPress={() => send(sent.email)} />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { alignItems: 'center', gap: 12 },
  badge: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: `${colors.action}1f` },
  title: { fontFamily: fonts.title, fontSize: 24, lineHeight: 31, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  wait: { minHeight: MIN_TOUCH, lineHeight: MIN_TOUCH },
  strong: { fontFamily: fonts.bodySemiBold, color: colors.text },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
}));
