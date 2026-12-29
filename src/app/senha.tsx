import { FirebaseError } from 'firebase/app';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PasswordField } from '@/components/account-fields';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { LinkSent, usePasswordLink } from '@/components/password-link';
import { ScreenHeader } from '@/components/profile/screen-header';
import { notify } from '@/components/toast';
import { authMessage, MIN_PASSWORD, passwordProblem } from '@/lib/account';
import { hasPassword, useAuth } from '@/lib/auth';
import { fonts, themed } from '@/theme';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/configuracoes'));

/** Trocar a senha sabendo a atual, ou pelo link no e-mail. Quem só entra com o Google cria a primeira pelo link. */
export default function SenhaScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user, changePassword } = useAuth();
  const link = usePasswordLink();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const email = user?.email;
  const change = user ? hasPassword(user) : true;
  const filled = current.length > 0 && next.length > 0 && again.length > 0;

  const save = async () => {
    const problem = passwordProblem({ current, next, again });
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await changePassword(current, next);
      notify('Senha trocada');
      leave();
    } catch (e) {
      setError(authMessage(e instanceof FirebaseError ? e.code : undefined, 'trocar'));
    } finally {
      setBusy(false);
    }
  };
  const problem = error ?? link.error;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={change ? 'Trocar senha' : 'Criar senha'} fallback="/configuracoes" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {link.sent ? (
          <>
            <LinkSent link={link} known />
            <Cta label="Voltar" onPress={leave} />
          </>
        ) : change ? (
          <>
            <PasswordField titled label="Senha atual" value={current} onChangeText={setCurrent} />
            <PasswordField titled label="Senha nova" hint={`${MIN_PASSWORD} caracteres ou mais`} fresh value={next} onChangeText={setNext} />
            <PasswordField titled label="Repita a senha nova" fresh value={again} onChangeText={setAgain} onSubmitEditing={() => filled && !busy && save()} />
            <Text style={styles.text}>Quem estiver com a sua conta aberta em outro aparelho vai precisar entrar de novo.</Text>
            {problem && (
              <Text style={styles.error} accessibilityRole="alert">
                {problem}
              </Text>
            )}
            <Cta label="Trocar senha" disabled={!filled} busy={busy} onPress={save} />
            {email && <TextButton label={link.busy ? 'Enviando…' : 'Esqueci a senha atual'} disabled={busy || link.busy} onPress={() => link.send(email)} />}
          </>
        ) : (
          <>
            <Text style={styles.lead}>Hoje você entra sem senha. Com uma, dá para entrar também com e-mail e senha.</Text>
            <Text style={styles.text}>O link para criar a senha vai para {email}.</Text>
            {problem && (
              <Text style={styles.error} accessibilityRole="alert">
                {problem}
              </Text>
            )}
            <Cta label="Enviar link" disabled={!email} busy={link.busy} onPress={() => email && link.send(email)} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert },
}));
