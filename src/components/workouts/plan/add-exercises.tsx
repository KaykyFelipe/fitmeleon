import { useEffect, useEffectEvent } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { themed, TIME } from '@/theme';
import type { Kind } from '@/workouts/choose';
import { count } from '@/workouts/describe';
import { MAX_PLAN_EXERCISES } from '@/workouts/plans';
import { ExercisePicker } from '../exercise-picker';

type Props = {
  title: string;
  kind: Kind;
  chosen: string[];
  history: Activity[];
  color: string;
  clock: SharedValue<number>;
  onPick: (name: string) => void;
  onDrop: (name: string) => void;
  onLibrary: () => void;
  onClose: () => void;
};

/** Escolher vários exercícios de uma vez, por cima da ficha. Tocar põe, tocar de novo tira. */
export function AddExercises({ title, kind, chosen, history, color, clock, onPick, onDrop, onLibrary, onClose }: Props) {
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const full = chosen.length >= MAX_PLAN_EXERCISES;
  const back = useEffectEvent(onClose);
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => handler.remove();
  }, []);
  return (
    <Animated.View style={styles.screen} entering={reduce ? undefined : FadeIn.duration(TIME.fade)} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)} accessibilityViewIsModal>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader title={title} onBack={onClose} />
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.content}>
          <ExercisePicker kind={kind} chosen={chosen} history={history} color={color} clock={clock} onPick={(n) => !full && onPick(n)} onDrop={onDrop} />
          <TextButton label="Ver a biblioteca de exercícios" onPress={onLibrary} />
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {full && <Text style={card.text}>A ficha chegou ao limite de {MAX_PLAN_EXERCISES} itens.</Text>}
          <Cta label={chosen.length === 0 ? 'Voltar para a ficha' : `Pronto, ${count(chosen.length, 'exercício', 'exercícios')}`} color={color} onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { ...StyleSheet.absoluteFill, zIndex: 6, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 12 },
  footer: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
}));
