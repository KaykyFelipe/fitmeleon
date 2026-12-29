import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountForm } from '@/components/account-form';
import { Chameleon } from '@/components/onboarding/chameleon';
import { TextButton } from '@/components/onboarding/controls';
import { Glow } from '@/components/onboarding/glow';
import { TailUnderline, WriteOn } from '@/components/onboarding/handwriting';
import { Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { notify } from '@/components/toast';
import { rememberEmail } from '@/lib/typed-email';
import { useDraft } from '@/onboarding/draft';
import { FIRST_STEP } from '@/onboarding/flow';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** Para quem já tem conta. */
export default function EntrarScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { unfinish, goTo } = useDraft();
  /** O Google ou a Apple não achou conta: o cadastro começa do início, com a pessoa já conectada. */
  const join = () => {
    goTo(FIRST_STEP);
    notify('Você ainda não tem conta. Vamos criar a sua.');
  };

  return (
    <View style={styles.screen}>
      <Glow color={colors.action} />
      <KeyboardAvoidingView style={[styles.column, { paddingTop: insets.top + 8 }]} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <Pressable
          style={styles.back}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/boas-vindas'))}
          accessibilityRole="button"
          accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </Pressable>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
          <Reveal pop style={styles.center}>
            <Chameleon size={104} look={{ x: 0, y: 0.9 }} />
          </Reveal>
          <View style={styles.center}>
            <WriteOn text="que bom te ver" size={26} color={colors.textSecondary} delay={250} />
            <Reveal index={2}>
              <Text style={styles.title} accessibilityRole="header">
                Entre na sua conta
              </Text>
            </Reveal>
            <TailUnderline delay={700} width={150} />
          </View>
          <AccountForm
            mode="entrar" onSubmit={unfinish} onNew={join}
            onForgot={(email) => {
              rememberEmail(email);
              router.push('/recuperar-senha');
            }}
          />
          <TextButton label="Ainda não tenho conta" onPress={() => router.replace('/onboarding')} />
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
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 36, color: colors.text },
}));
