import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeOut, type SharedValue } from 'react-native-reanimated';

import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { themed, TIME } from '@/theme';
import type { LiveSession } from '@/workouts/live';
import { ExercisePicker } from '../exercise-picker';

type Props = { session: LiveSession; history: Activity[]; color: string; clock: SharedValue<number>; onPick: (name: string) => void; onClose: () => void };

/** Exercício novo no meio do treino: um toque escolhe e volta para a tabela, que continua onde estava. */
export function AddExercise({ session, history, color, clock, onPick, onClose }: Props) {
  const styles = useStyles();
  const card = useCard();
  const reduce = useReduceMotion();
  return (
    <Animated.View
      style={styles.screen}
      entering={reduce ? undefined : FadeIn.duration(TIME.fade)}
      exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}
      accessibilityViewIsModal>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader title="Adicionar exercício" onBack={onClose} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text style={card.text}>Ele entra no fim da lista. Para mudar de lugar, segure o nome e arraste.</Text>
          <ExercisePicker chosen={session.items.map((i) => i.name)} history={history} color={color} clock={clock} onPick={onPick} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { ...StyleSheet.absoluteFill, zIndex: 6, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 12 },
}));
