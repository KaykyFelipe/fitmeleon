import { createContext, useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLeon } from '@/components/leon/stage';
import type { Answers } from '@/onboarding/flow';
import { fonts, themed } from '@/theme';
import { Cta, TextButton } from './controls';
import { TailUnderline } from './handwriting';
import { Reveal } from './reveal';

export type StepApi = {
  answers: Answers;
  set: (patch: Partial<Answers>) => void;
  /** Avança. `patch` grava respostas junto, para a próxima tela já contar com elas. */
  next: (patch?: Partial<Answers>) => void;
  color: string;
  /** Troca a cor da tela enquanto ela estiver aberta. */
  tone: (color: string | null) => void;
  /** O Leon está nesta tela, e não em cima da barra de progresso. */
  staged: boolean;
  today: Date;
  canContinue: boolean;
};
export const StepContext = createContext<StepApi | null>(null);

export function useStep(): StepApi {
  const value = useContext(StepContext);
  if (!value) throw new Error('useStep precisa estar dentro do onboarding.');
  return value;
}

type Props = {
  eyebrow?: string;
  title: string;
  underline?: boolean;
  children?: ReactNode;
  /** Texto do botão principal. Sem ele, a tela desenha o próprio rodapé. */
  cta?: string;
  /** Falta alguma coisa que só esta tela sabe, como a resposta do servidor. */
  waiting?: boolean;
  onCta?: () => void;
  skip?: { label: string; onPress: () => void };
  footer?: ReactNode;
  /** Telas com roleta desligam a rolagem para o arrasto não brigar. */
  scroll?: boolean;
};

/** Moldura de toda pergunta: frase curta, título, conteúdo em cascata e botão embaixo. */
export function Step({ eyebrow, title, underline = false, children, cta, waiting = false, onCta, skip, footer, scroll = true }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { next, color, canContinue, staged } = useStep();
  const { scroll: scrolled, moved } = useLeon();
  const follow = useAnimatedScrollHandler((e) => {
    if (staged) scrolled.set(e.contentOffset.y);
  });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <Animated.ScrollView
        style={styles.flex}
        onScroll={follow}
        scrollEventThrottle={16}
        onLayout={moved}
        onContentSizeChange={moved}
        contentContainerStyle={styles.content}
        scrollEnabled={scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          {eyebrow && (
            <Reveal>
              <Text style={styles.eyebrow}>{eyebrow}</Text>
            </Reveal>
          )}
          <Reveal index={1}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
          </Reveal>
          {underline && (
            <View style={styles.underline}>
              <TailUnderline color={color} delay={450} width={150} />
            </View>
          )}
        </View>
        {children}
      </Animated.ScrollView>
      <Reveal index={5} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        {footer}
        {cta && <Cta label={cta} color={color} disabled={!canContinue || waiting} onPress={onCta ?? (() => next())} />}
        {skip && <TextButton label={skip.label} onPress={skip.onPress} />}
      </Reveal>
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 20, gap: 24 },
  head: { gap: 6 },
  eyebrow: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 35, color: colors.text, textAlign: 'center' },
  underline: { alignItems: 'center' },
  footer: { paddingHorizontal: 24, paddingTop: 8, gap: 4 },
}));
