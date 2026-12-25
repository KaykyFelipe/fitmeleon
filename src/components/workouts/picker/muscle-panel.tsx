import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { GlassPanel, type Rect } from '@/components/glass-panel';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { anchorOf, BODY_RATIO } from '@/workouts/body-touch';
import { count } from '@/workouts/describe';
import { MUSCLES, sideOf, type Muscle, type Side } from '@/workouts/muscles';
import type { BodyColors } from '../body-map';
import { SpinBody } from './spin-body';

/** Os nomes de cada lado do corpo, de cima para baixo, para as linhas não se cruzarem. */
const NAMES: Record<Side, { left: Muscle[]; right: Muscle[] }> = {
  front: { left: ['shoulders', 'biceps', 'forearms', 'quads'], right: ['chest', 'abs', 'adductors'] },
  back: { left: ['traps', 'triceps', 'lowerBack', 'hamstrings'], right: ['back', 'glutes', 'calves'] },
};
const SIDES: { value: Side; text: string }[] = [
  { value: 'front', text: 'Frente' },
  { value: 'back', text: 'Costas' },
];
/** Altura de cada nome, em partes do corpo. Nenhum fica na altura das mãos, que é onde o corpo é mais largo. */
const LEVELS: Partial<Record<Muscle, number>> = {
  shoulders: 0.09, biceps: 0.22, forearms: 0.35, quads: 0.64, chest: 0.12, abs: 0.31, adductors: 0.62,
  traps: 0.09, triceps: 0.22, lowerBack: 0.35, hamstrings: 0.64, back: 0.12, glutes: 0.33, calves: 0.7,
};
/** Daqui para baixo são só as pernas, e sobra mais lugar para o nome. */
const LEGS = 0.56;
const SHORT: Partial<Record<Muscle, string>> = { hamstrings: 'Posterior' };
const LINE = 44;

type Props = {
  from: Rect;
  options: { muscle: Muscle; many: number }[];
  value: Muscle[];
  many: number;
  color: string;
  onToggle: (m: Muscle) => void;
  onClear: () => void;
  onClose: () => void;
};

/** O corpo inteiro no vidro, de frente ou de costas: tocar no músculo, ou no nome ligado a ele, acende. */
export function MusclePanel({ from, options, value, many, color, onToggle, onClear, onClose }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const [side, setSide] = useState<Side>(value.length > 0 ? sideOf(value[0]) : 'front');
  const [look, setLook] = useState({ x: -0.8, y: 0.8 });
  const width = Math.min(window.width - 20, 520) - 28;
  const height = Math.round(Math.max(280, Math.min(430, window.height * 0.5, width * 1.12)));
  const wide = height * BODY_RATIO;
  const edge = (width - wide) / 2;
  const light = lift(color, 0.45);
  const manyOf = (m: Muscle) => options.find((o) => o.muscle === m)?.many ?? 0;
  const colored: BodyColors = {};
  for (const m of value) colored[m] = { color, level: 1 };
  const touch = (m: Muscle) => {
    if (manyOf(m) === 0 && !value.includes(m)) return;
    const [x, y] = anchorOf(side, m, NAMES[side].left.includes(m)) ?? [0.5, 0.5];
    setLook({ x: x * 2 - 1.6, y: 0.2 + y * 0.8 });
    onToggle(m);
  };

  const column = (list: Muscle[], left: boolean) =>
    list.map((m) => {
      const at = anchorOf(side, m, left);
      if (!at) return null;
      const part = LEVELS[m] ?? 0.5;
      /** Até onde vai o nome, para a linha começar depois dele. */
      const room = edge + wide * (part > LEGS ? 0.2 : 0.1);
      return { m, room, level: part * height, x: edge + at[0] * wide, y: at[1] * height, on: value.includes(m), none: manyOf(m) === 0 && !value.includes(m), left };
    }).filter((n) => n !== null);
  const names = [...column(NAMES[side].left, true), ...column(NAMES[side].right, false)];

  return (
    <GlassPanel from={from} title="Que músculo?" detail={count(many, 'exercício', 'exercícios')} color={color} lit={value.length > 0} look={look} onClear={onClear} onClose={onClose}>
      <View style={styles.center}>
        <SpinBody side={side} height={height} width={width} colored={colored} onSide={setSide} onPress={touch}>
          <Animated.View key={side} entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[styles.over, { width, height }]}>
            <Svg width={width} height={height} style={styles.lines}>
              {names.map((n) => {
                const begin = n.left ? n.room : width - n.room;
                const tint = n.on ? light : colors.soft;
                return (
                  <G key={n.m} opacity={n.none ? 0.3 : 1}>
                    <Path d={`M${begin} ${n.level}H${begin + (n.left ? 8 : -8)}L${n.x} ${n.y}`} stroke={tint} strokeWidth={n.on ? 2 : 1} strokeOpacity={n.on ? 1 : 0.7} fill="none" strokeLinejoin="round" />
                    <Circle cx={n.x} cy={n.y} r={n.on ? 4 : 2.6} fill={n.on ? colors.text : tint} />
                  </G>
                );
              })}
            </Svg>
            {names.map((n) => (
              <View key={n.m} style={[styles.name, { top: n.level - LINE / 2, width: n.room - 6 }, n.left ? styles.left : styles.right]}>
                <Tap onPress={() => touch(n.m)} disabled={n.none} accessibilityRole="checkbox" aria-checked={n.on} accessibilityLabel={`${MUSCLES[n.m]}, ${count(manyOf(n.m), 'exercício', 'exercícios')}`}>
                  <View style={[styles.tag, n.none && styles.off]}>
                    <Text style={[styles.muscle, width < 300 && styles.small, !n.left && styles.toRight, n.on && { fontFamily: fonts.title, color: light }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.1}>
                      {SHORT[n.m] ?? MUSCLES[n.m]}
                    </Text>
                    <Text style={[styles.many, !n.left && styles.toRight]} maxFontSizeMultiplier={1.1}>
                      {manyOf(n.m)}
                    </Text>
                  </View>
                </Tap>
              </View>
            ))}
          </Animated.View>
        </SpinBody>
        <View style={styles.dial} accessibilityRole="tablist">
          {SIDES.map((s, i) => {
            const on = s.value === side;
            const lit = value.filter((m) => sideOf(m) === s.value).length;
            return (
              <View key={s.value} style={styles.half}>
                {i === 1 && <MaterialCommunityIcons name="rotate-3d-variant" size={20} color={colors.soft} />}
                <Tap onPress={() => setSide(s.value)} hitSlop={6} accessibilityRole="tab" aria-selected={on} accessibilityLabel={`${s.text}${lit > 0 ? `, ${count(lit, 'escolhido', 'escolhidos')}` : ''}`}>
                  <View style={styles.way}>
                    <Text style={[styles.side, on && styles.on]} maxFontSizeMultiplier={1.2}>
                      {s.text}
                    </Text>
                    {lit > 0 && !on && <View style={[styles.spark, { backgroundColor: light }]} />}
                  </View>
                </Tap>
              </View>
            );
          })}
        </View>
      </View>
    </GlassPanel>
  );
}

const useStyles = themed(({ colors }) => ({
  center: { alignItems: 'center', paddingHorizontal: 14, paddingBottom: 8 },
  over: { position: 'absolute', left: 0, top: 0, pointerEvents: 'box-none' },
  lines: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  name: { position: 'absolute' },
  left: { left: 4 },
  right: { right: 4 },
  tag: { height: LINE, justifyContent: 'center' },
  off: { opacity: 0.35 },
  muscle: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  small: { fontSize: 12.5 },
  toRight: { textAlign: 'right' },
  many: { fontFamily: fonts.number, fontSize: 12.5, lineHeight: 16, color: colors.soft },
  dial: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingTop: 4 },
  half: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  way: { minHeight: 44, minWidth: 64, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  side: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.soft },
  on: { fontFamily: fonts.title, color: colors.text },
  spark: { width: 7, height: 7, borderRadius: 4 },
}));
