import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { colors, fonts } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { MoveFigure } from './move-figure';

type Shared = { open: SharedValue<number>; width: number; color: string; clock: SharedValue<number> };

/** `side`: -1 à esquerda, 0 no meio, 1 à direita. */
function Paper({ side, name, open, width, color, clock }: Shared & { side: number; name: string }) {
  const exercise = findExercise(name);
  const fan = useAnimatedStyle(() => {
    const p = open.get();
    return { transform: [{ translateX: side * width * 0.31 * p }, { translateY: (1 - p) * 34 - p * (width * 0.24 - Math.abs(side) * 14) }, { rotate: `${side * 9 * p}deg` }] };
  });
  return (
    <Animated.View style={[styles.paper, { left: (width - PAPER) / 2, top: width * 0.12 }, fan]}>
      {exercise && <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={86} height={74} clock={clock} />}
      <Text style={styles.name} numberOfLines={exercise ? 2 : 5}>
        {name}
      </Text>
    </Animated.View>
  );
}

/** Os três primeiros exercícios da ficha, em leque, saindo de dentro da pasta. Vão como filhos de `Folder`. */
export function Papers({ names, ...shared }: Shared & { names: string[] }) {
  const shown = names.slice(0, 3);
  return shown.map((name, i) => <Paper key={`${i}-${name}`} side={i - (shown.length - 1) / 2} name={name} {...shared} />);
}

const PAPER = 116;

const styles = StyleSheet.create({
  paper: {
    position: 'absolute', width: PAPER, height: 124, borderRadius: 14, borderWidth: 1, borderColor: colors.glassStrong, backgroundColor: colors.card, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4,
  },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 15, color: colors.text, textAlign: 'center' },
});
