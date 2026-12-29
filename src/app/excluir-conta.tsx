import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PasswordField } from '@/components/account-fields';
import { Dialog, DialogOption } from '@/components/dialog';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { LinkSent, usePasswordLink } from '@/components/password-link';
import { ScreenHeader } from '@/components/profile/screen-header';
import { notify } from '@/components/toast';
import { authMessage, codeOf } from '@/lib/account';
import { proofOf, useAuth } from '@/lib/auth';
import { notPublished, useMyProfile } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { fonts, themed, useTheme } from '@/theme';

const WHO = { google: 'o Google', apple: 'a Apple' } as const;

/** Exigência da Apple e do Google: a conta que nasce no app sai por ele, com tudo dentro, sem pedir por e-mail. */
export default function ExcluirContaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const demo = useDemo();
  const { user, deleteAccount } = useAuth();
  const profile = useMyProfile(user?.uid);
  const link = usePasswordLink();
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'idle' | 'asking' | 'deleting'>('idle');
  const [error, setError] = useState<string | null>(null);
  const username = profile.status === 'ready' ? profile.value?.username : null;
  const proof = user ? proofOf(user) : 'recent';

  const erase = async () => {
    setState('deleting');
    setError(null);
    try {
      if (await deleteAccount(password)) return notify('Conta excluída');
    } catch (e) {
      const code = codeOf(e);
      setError(
        notPublished(e)
          ? 'A exclusão ainda não foi liberada no servidor. Nada foi apagado.'
          : code?.includes('/') && !code.startsWith('storage/')
            ? authMessage(code, 'excluir')
            : 'Não deu para apagar tudo. Confira a internet e tente de novo: a exclusão continua de onde parou.',
      );
    }
    setState('idle');
  };

  const problem = error ?? link.error;
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Excluir conta" fallback="/configuracoes" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {link.sent ? (
          <LinkSent link={link} known />
        ) : (
          <>
            <Text style={styles.lead}>
              Seus treinos, fichas, peso, posts, fotos, comentários e curtidas saem do Fitmeleon{username ? `, e o @${username} fica livre para outra pessoa` : ''}. Não dá para desfazer.
            </Text>
            {proof === 'password' && <PasswordField titled label="Sua senha" value={password} onChangeText={setPassword} />}
            {demo && <Text style={styles.text}>Os dados de exemplo estão ligados: excluir está desativado.</Text>}
            {problem && (
              <Text style={styles.error} accessibilityRole="alert">
                {problem}
              </Text>
            )}
            <Cta label="Excluir minha conta" color={colors.danger} disabled={!user || demo || (proof === 'password' && !password)} onPress={() => setState('asking')} />
            {proof === 'password' && user?.email && (
              <TextButton label={link.busy ? 'Enviando…' : 'Esqueci a senha'} disabled={link.busy} onPress={() => link.send(user.email!)} />
            )}
          </>
        )}
      </ScrollView>
      {state === 'asking' && (
        <Dialog
          title="Excluir para sempre?" text={proof === 'google' || proof === 'apple' ? `Antes, ${WHO[proof]} confirma que é você.` : undefined}
          onClose={() => setState('idle')}>
          <Cta label="Manter a conta" onPress={() => setState('idle')} />
          <DialogOption label="Excluir" danger onPress={erase} />
        </Dialog>
      )}
      {state === 'deleting' && (
        <Dialog title="Excluindo sua conta" text="Deixe o app aberto até terminar.">
          <View style={styles.busy}>
            <ActivityIndicator size="large" color={colors.text} />
          </View>
        </Dialog>
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  lead: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert },
  busy: { paddingVertical: 14 },
}));
