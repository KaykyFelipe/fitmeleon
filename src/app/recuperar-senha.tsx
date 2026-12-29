import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmailField } from '@/components/account-fields';
import { Chameleon } from '@/components/onboarding/chameleon';
import { Cta } from '@/components/onboarding/controls';
import { Glow } from '@/components/onboarding/glow';
import { Reveal } from '@/components/onboarding/reveal';
import { LinkSent, usePasswordLink } from '@/components/password-link';
import { Pressable } from '@/components/pressable';
import { CONTACT } from '@/legal/documents';
import { authMessage, looksLikeEmail } from '@/lib/account';
import { rememberedEmail } from '@/lib/typed-email';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** Para quem não consegue entrar: um link no e-mail cria uma senha nova. */
export default function RecuperarSenhaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState(rememberedEmail);
  const link = usePasswordLink();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/entrar'));
  const submit = () => (looksLikeEmail(email) ? void link.send(email) : link.fail(authMessage('auth/invalid-email', 'recuperar')));

  return (
    <View style={styles.screen}>
      <Glow color={colors.action} />
      <KeyboardAvoidingView style={[styles.column, { paddingTop: insets.top + 8 }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <Pressable style={styles.back} onPress={back} accessibilityRole="button" accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </Pressable>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
          {link.sent ? (
            <>
              <LinkSent link={link} />
              <Cta label="Voltar para Entrar" onPress={back} />
            </>
          ) : (
            <>
              <Reveal pop style={styles.center}>
                <Chameleon size={104} look={{ x: 0, y: 0.9 }} />
              </Reveal>
              <Reveal index={1} style={styles.words}>
                <Text style={styles.title} accessibilityRole="header">
                  Recupere sua conta
                </Text>
                <Text style={styles.text}>Digite o e-mail da sua conta. Você recebe um link para criar uma senha nova.</Text>
              </Reveal>
              <Reveal index={2} style={styles.form}>
                <EmailField value={email} onChangeText={setEmail} returnKeyType="send" onSubmitEditing={() => !link.busy && submit()} />
                {link.error && (
                  <Text style={styles.error} accessibilityRole="alert">
                    {link.error}
                  </Text>
                )}
                <Cta label="Enviar link" disabled={email.trim().length === 0} busy={link.busy} onPress={submit} />
              </Reveal>
            </>
          )}
          <Text style={styles.help}>Não lembra qual e-mail usou? Escreva para {CONTACT}.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  column: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 22 },
  center: { alignItems: 'center' },
  words: { gap: 8 },
  form: { gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 36, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.textSecondary, textAlign: 'center' },
  error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.alert, textAlign: 'center' },
  help: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary, textAlign: 'center' },
}));
