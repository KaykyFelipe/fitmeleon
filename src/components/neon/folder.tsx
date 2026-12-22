import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { colors, fonts, mix, MODALITIES, type WorkoutModality } from '@/theme';
import { halo } from './glow-card';
import { useLight } from './light';

/** Folhas do logo, como marca d'água. */
const LEAVES = 'M325 292A176 176 0 0 1 501 467V608A176 174 0 0 1 325 435ZM699 292A176 176 0 0 0 523 467V608A176 174 0 0 0 699 435Z';
/** Até onde a frente tomba. */
const OPEN_ANGLE = -62;

/** Altura da pasta para uma largura, já com a aba. */
export const folderHeight = (width: number) => Math.round(width * 0.66);

/** Fundo da pasta com a aba no alto, à esquerda. */
function backShape(w: number, h: number, tab: number): string {
  const r = 20;
  const end = w * 0.32;
  return (
    `M0 ${r}Q0 0 ${r} 0H${end - 6}Q${end + 8} 0 ${end + 15} ${tab * 0.5}Q${end + 22} ${tab} ${end + 38} ${tab}` +
    `H${w - r}Q${w} ${tab} ${w} ${tab + r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}Z`
  );
}

type Props = {
  /** A, B, C… */
  tab: string;
  name: string;
  /** "4 exercícios · Última vez: há 3 dias" */
  meta: string;
  modality: WorkoutModality;
  width: number;
  /** Borda acesa. */
  lit?: boolean;
  /** 0 fechada, 1 aberta. */
  open?: SharedValue<number>;
  /** Papéis: ficam entre o fundo e a frente. */
  children?: ReactNode;
};

/** A pasta de uma ficha. A frente tomba presa pela borda de baixo e solta a luz de dentro. */
export function Folder({ tab, name, meta, modality, width, lit = false, open, children }: Props) {
  const { color } = MODALITIES[modality];
  const label = modalityLabel(modality);
  const glow = useSvgId('luz');
  const closed = useSharedValue(0);
  const p = open ?? closed;
  const light = useLight(lit);
  const height = folderHeight(width);
  const tabHeight = Math.round(width * 0.1);

  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: width * 3 }, { rotateX: `${interpolate(p.get(), [-0.1, 0, 1, 1.3], [3, 0, OPEN_ANGLE, OPEN_ANGLE - 7], 'clamp')}deg` }],
  }));
  const inside = useAnimatedStyle(() => ({ opacity: interpolate(p.get(), [0, 0.35, 1], [0, 0.5, 1], 'clamp') }));
  const border = useAnimatedStyle(() => ({ opacity: light.get() }));

  return (
    <View style={{ width, height }} accessible accessibilityLabel={`Ficha ${tab}, ${name}. ${label}. ${meta}`}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path d={backShape(width, height, tabHeight)} fill={mix(color, colors.background, 0.5)} />
      </Svg>
      <Text style={[styles.tab, { height: tabHeight + 4, lineHeight: tabHeight + 4 }]}>{tab}</Text>

      <Animated.View style={[styles.light, { height: height * 1.7, top: -height * 0.7 }, inside]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={glow} cx="50%" cy="68%" rx="58%" ry="66%">
              <Stop offset="0" stopColor={color} stopOpacity={0.62} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${glow})`} />
        </Svg>
      </Animated.View>

      {children}

      <Animated.View style={[styles.front, { top: tabHeight + 8, backgroundColor: mix(color, colors.card, 0.86), borderColor: mix(color, colors.card, 0.6) }, front]}>
        <View style={styles.watermark}>
          <Svg width={width * 0.36} height={width * 0.31} viewBox="317 285 390 330">
            <Path d={LEAVES} fill={color} opacity={0.13} />
          </Svg>
        </View>
        <Animated.View style={[styles.border, halo(color), border]} />
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
        <View>
          <View style={styles.kind}>
            <MaterialCommunityIcons name={MODALITY_ICON[modality]} size={18} color={color} />
            <Text style={[styles.label, { color }]}>{label}</Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { position: 'absolute', left: 20, top: 0, fontFamily: fonts.title, fontSize: 20, color: colors.text },
  light: { position: 'absolute', left: '-12%', right: '-12%', pointerEvents: 'none' },
  front: {
    position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: 20, borderWidth: 1, padding: 18, justifyContent: 'space-between', transformOrigin: '50% 100%',
  },
  watermark: { position: 'absolute', right: 10, bottom: 8 },
  border: { position: 'absolute', left: -1, top: -1, right: -1, bottom: -1, borderRadius: 20, pointerEvents: 'none' },
  name: { fontFamily: fonts.title, fontSize: 25, lineHeight: 30, letterSpacing: -0.5, color: colors.text },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  meta: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.textSecondary },
});
