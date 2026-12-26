import { useEffect, useEffectEvent, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { ScreenHeader } from '@/components/profile/screen-header';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { findExercise, sameName } from '@/workouts/catalog';
import type { Kind } from '@/workouts/choose';
import { CatalogList } from './catalog-list';
import { Chosen } from './chosen';
import { InfoSheet } from './info-sheet';

type Props = {
  title: string;
  modality: WorkoutModality;
  kind: Kind;
  /** Os que já estão na ficha ou no treino. */
  taken: string[];
  takenLabel: string;
  /** Quantos ainda cabem. */
  room?: number;
  /** Escolher um só, para o lugar deste: a lista abre nos do mesmo músculo, e o primeiro toque já responde. */
  instead?: string;
  history: Activity[];
  onAdd: (names: string[]) => void;
  onClose: () => void;
};

/** Escolher exercícios, por cima da tela que pediu: tocar em quantos quiser e guardar todos de uma vez. */
export function ExercisePicker({ title, modality, kind, taken, takenLabel, room = Infinity, instead, history, onAdd, onClose }: Props) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { color } = modalities[modality];
  const [chosen, setChosen] = useState<string[]>([]);
  const [info, setInfo] = useState<string | null>(null);
  const back = useEffectEvent(onClose);
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => handler.remove();
  }, []);
  const among = (list: string[]) => (name: string) => list.some((n) => sameName(n) === sameName(name));
  const toggle = (name: string) => {
    if (instead !== undefined) return onAdd([name]);
    if (among(chosen)(name)) setChosen((c) => c.filter((n) => sameName(n) !== sameName(name)));
    else if (chosen.length >= room) haptic.select();
    else setChosen((c) => [...c, name]);
  };
  return (
    <Animated.View style={styles.screen} entering={reduce ? undefined : FadeIn.duration(TIME.fade)} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)} accessibilityViewIsModal>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader title={title} onBack={onClose} />
        <View style={styles.flex}>
          <CatalogList
            muscle={instead === undefined ? undefined : findExercise(instead)?.primary}
            kind={kind} history={history} color={color} chosen={chosen} taken={taken} takenLabel={takenLabel} onPress={toggle} onInfo={setInfo} onCreate={toggle}
            tray={chosen.length > 0 && <Chosen names={chosen} color={color} full={chosen.length >= room} onDrop={toggle} onAdd={() => onAdd(chosen)} />}
          />
        </View>
      </KeyboardAvoidingView>
      {info && <InfoSheet name={info} kind={kind} history={history} color={color} chosen={among(chosen)} taken={among(taken)} takenLabel={takenLabel} onToggle={toggle} onClose={() => setInfo(null)} />}
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { ...StyleSheet.absoluteFill, zIndex: 6, backgroundColor: colors.background },
  flex: { flex: 1 },
}));
