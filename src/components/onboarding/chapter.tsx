import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import type { StepId } from '@/onboarding/flow';
import { fonts, themed } from '@/theme';
import { Chameleon } from './chameleon';
import { TailUnderline, WriteOn } from './handwriting';
import { Reveal } from './reveal';
import { useStep } from './step';

const CHAPTERS: Partial<Record<StepId, { title: string; text: string; look: { x: number; y: number } }>> = {
  'cap-comeco': { title: 'Quem é você?', text: 'Um minuto para a gente se conhecer.', look: { x: 0, y: 0.6 } },
  'cap-objetivo': { title: 'Aonde quer chegar?', text: 'Agora, o seu objetivo.', look: { x: 1, y: -0.6 } },
  'cap-treino': { title: 'Qual é a sua cor?', text: 'Cada treino tem a sua. Vamos achar a sua.', look: { x: -1, y: 0 } },
  'cap-prato': { title: 'E no prato?', text: 'Só o básico sobre a sua comida.', look: { x: 0, y: 1 } },
};

const STAY = 2700;

/** Abertura de cada parte. Segue sozinha, ou na hora com um toque. */
export function Chapter({ id }: { id: StepId }) {
  const styles = useStyles();
  const { next, color } = useStep();
  const chapter = CHAPTERS[id]!;

  useEffect(() => {
    const timer = setTimeout(() => next(), STAY);
    return () => clearTimeout(timer);
    // Um só relógio por capítulo, mesmo que a tela redesenhe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <Pressable style={styles.screen} onPress={() => next()} accessibilityRole="button" accessibilityHint="Toque para continuar">
      <Reveal pop>
        <Chameleon size={120} color={color} look={chapter.look} />
      </Reveal>
      <View style={styles.title}>
        <WriteOn text={chapter.title} size={40} delay={350} />
        <TailUnderline color={color} delay={1000} width={210} />
      </View>
      <Reveal delay={1150}>
        <Text style={styles.text}>{chapter.text}</Text>
      </Reveal>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22, padding: 24 },
  title: { alignItems: 'center' },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.textSecondary, textAlign: 'center' },
}));
