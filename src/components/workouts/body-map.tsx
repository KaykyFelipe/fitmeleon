import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { BODY_ART } from '@/workouts/body-art';
import { BODY_RATIO, muscleAt } from '@/workouts/body-touch';
import { MUSCLE_IDS, type Muscle, type Side } from '@/workouts/muscles';

export type BodyColors = Partial<Record<Muscle, { color: string; level: number }>>;

/** Cor da pele do manequim, por baixo da luz e da sombra. */
export const FLESH = '#b4b6bc';

type Props = {
  side: Side;
  height: number;
  colored?: BodyColors;
  selected?: Muscle | null;
  onPress?: (muscle: Muscle) => void;
  /** Acende um músculo por vez, de cima para baixo. Sem isso, a cor vem na hora. */
  cascade?: boolean;
};

function Lit({ source, color, level, delay }: { source: number; color: string; level: number; delay: number }) {
  const reduce = useReduceMotion();
  const shown = useSharedValue(reduce ? level : 0);
  useEffect(() => {
    shown.set(reduce ? level : withDelay(delay, withTiming(level, { duration: delay > 0 ? 450 : 200 })));
  }, [delay, level, reduce, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={source} style={styles.fill} contentFit="fill" tintColor={color} />
    </Animated.View>
  );
}

/** O manequim de frente ou de costas. Cada músculo ganha a cor aos poucos, por baixo da luz e da sombra do corpo. */
export function BodyMap({ side, height, colored = {}, selected = null, onPress, cascade = false }: Props) {
  const { colors } = useTheme();
  const art = BODY_ART[side];
  const width = Math.round(height * BODY_RATIO);
  const lit = MUSCLE_IDS.filter((m) => art.muscles[m] && colored[m]);
  // Sem o relevo, que é a imagem maior, o corpo apareceria antes como uma sombra lisa.
  const [ready, setReady] = useState(false);
  const body = (
    <View style={{ width, height, pointerEvents: 'none', opacity: ready ? 1 : 0 }}>
      <Image source={art.shape} style={styles.fill} contentFit="fill" tintColor={FLESH} />
      {lit.map((m, i) => (
        <Lit key={m} source={art.muscles[m]!} color={colored[m]!.color} level={colored[m]!.level} delay={cascade ? 150 + i * 90 : 0} />
      ))}
      {selected && art.muscles[selected] && <Lit key={`tocado-${selected}`} source={art.muscles[selected]} color={colors.text} level={0.6} delay={0} />}
      <Image source={art.relief} style={styles.fill} contentFit="fill" onLoad={() => setReady(true)} />
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      // O nome de cada músculo está sempre em uma lista ao lado: o desenho é um atalho para quem vê.
      accessible={false}
      onPress={(e) => {
        const { locationX, locationY } = e.nativeEvent;
        const muscle = muscleAt(side, locationX / width, locationY / height);
        if (muscle) onPress(muscle);
      }}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({ fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' } });
