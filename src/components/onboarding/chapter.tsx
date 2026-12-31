import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { ARRIVE, LeonSpot } from '@/components/leon/stage';
import { Pressable } from '@/components/pressable';
import type { Cue } from '@/leon/engine';
import type { StepId } from '@/onboarding/flow';
import { fonts, themed, useTheme, type Theme } from '@/theme';
import { TailUnderline, WriteOn } from './handwriting';
import { Reveal } from './reveal';
import { useStep } from './step';

type Opening = { title: string; text: string; cues: (theme: Theme) => Cue[]; stay?: number };

const CHAPTERS: Partial<Record<StepId, Opening>> = {
  'cap-comeco': {
    title: 'Oi! Eu sou o Leon',
    text: 'Me conta de você?',
    stay: 3400,
    cues: () => [
      { do: 'look', x: 0.1, y: -0.1 }, { do: 'face', at: 0.35, face: 'happy' }, { do: 'set', at: 0.35, to: { wag: 0.8 } }, { do: 'hop', at: 0.7 }, { do: 'set', at: 1.6, to: { wag: 0 } },
      { do: 'face', at: 1.7, face: 'calm' }, { do: 'look', at: 1.8, x: 0.2, y: 0.6 },
    ],
  },
  'cap-objetivo': {
    title: 'Aonde quer chegar?',
    text: 'Agora, o seu objetivo.',
    cues: () => [{ do: 'look', x: 0.9, y: -0.6 }, { do: 'side', at: 0.6, side: -1 }, { do: 'side', at: 1.1, side: 1 }, { do: 'face', at: 1.4, face: 'wide' }, { do: 'hop', at: 1.5 }],
  },
  'cap-treino': {
    title: 'Qual é a sua cor?',
    text: 'Cada treino tem a sua. Vamos achar a sua.',
    // Vermelho, azul, roxo e, no fim, todas de novo.
    cues: ({ modalities }) => [
      { do: 'look', x: 0, y: 0.2 }, { do: 'paint', at: 0.15, color: modalities.crossfit.color }, { do: 'paint', at: 0.65, color: modalities.run.color }, { do: 'paint', at: 1.15, color: modalities.gym.color },
      { do: 'paint', at: 1.65, color: null }, { do: 'face', at: 1.7, face: 'happy' },
    ],
  },
  'cap-prato': {
    title: 'E no prato?',
    text: 'Só o básico sobre a sua comida.',
    cues: () => [{ do: 'form', at: 0.25, form: 'apple', face: 'wide' }, { do: 'spin', at: 0.35, time: 0.6 }, { do: 'form', at: 1.5, form: 'chameleon', face: 'happy' }, { do: 'hop', at: 1.65, power: 0.7 }],
  },
};

const STAY = 2900;

/** Abertura de cada parte. Segue sozinha, ou na hora com um toque. */
export function Chapter({ id }: { id: StepId }) {
  const styles = useStyles();
  const theme = useTheme();
  const { next, color } = useStep();
  const chapter = CHAPTERS[id]!;

  useEffect(() => {
    const timer = setTimeout(() => next(), chapter.stay ?? STAY);
    return () => clearTimeout(timer);
    // Um só relógio por capítulo, mesmo que a tela redesenhe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <Pressable style={styles.screen} onPress={() => next()} accessibilityRole="button" accessibilityHint="Toque para continuar">
      <LeonSpot size={150} cues={chapter.cues(theme)} />
      <View style={styles.title}>
        <WriteOn text={chapter.title} size={40} delay={ARRIVE * 1000 - 200} />
        <TailUnderline color={color} delay={1300} width={210} />
      </View>
      <Reveal delay={1400}>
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
