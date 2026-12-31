import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { SOURCE } from '@/lib/steps/device';
import { fonts, mix, STAGGER, themed, TIME, useTheme, type PlanModality } from '@/theme';
import { BEST_OF, type Disc } from '@/workouts/day';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const R = 36;
const TICKS = 40;
/** Altura do desenho e onde fica o centro dos círculos nele. */
export const HEIGHT = 128;
export const CENTER = 56;
/** Centro de cada círculo, em parte da largura. */
const PLACES = [0.213, 0.5, 0.787];

/** Os primeiros `n` tracinhos da volta, a partir do alto. */
function ticks(cx: number, n: number): string {
  'worklet';
  let d = 'M0 0';
  for (let i = 0; i < n; i++) {
    const a = (i / TICKS) * Math.PI * 2 - Math.PI / 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    d += `M${(cx + c * 28.5).toFixed(2)} ${(CENTER + s * 28.5).toFixed(2)}L${(cx + c * 33).toFixed(2)} ${(CENTER + s * 33).toFixed(2)}`;
  }
  return d;
}

/** A barra de metal que passa por trás dos círculos. */
export function Bar({ from, to }: { from: number; to: number }) {
  const metal = useSvgId('metal');
  return (
    <>
      <Defs>
        <LinearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#aab0b7" />
          <Stop offset="0.5" stopColor="#6b727b" />
          <Stop offset="1" stopColor="#33373d" />
        </LinearGradient>
      </Defs>
      <Rect x={from} y={CENTER - 3.5} width={to - from} height={7} rx={3.5} fill={`url(#${metal})`} />
    </>
  );
}

/** O que liga os três círculos: barra com anilhas, percurso, alças de kettlebell ou corda de pular. Só enfeite. */
function Scene({ modality, width }: { modality: PlanModality; width: number }) {
  const { colors, modalities } = useTheme();
  const { color } = modalities[modality];
  const metal = useSvgId('metal');
  const y = CENTER;
  switch (modality) {
    case 'gym':
      return (
        <>
          <Defs>
            <LinearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#aab0b7" />
              <Stop offset="0.5" stopColor="#6b727b" />
              <Stop offset="1" stopColor="#33373d" />
            </LinearGradient>
          </Defs>
          <Rect x={14} y={y - 3.5} width={width - 28} height={7} rx={3.5} fill={`url(#${metal})`} />
          <Rect x={24} y={y - 9} width={9} height={18} rx={3} fill={`url(#${metal})`} />
          <Rect x={width - 33} y={y - 9} width={9} height={18} rx={3} fill={`url(#${metal})`} />
        </>
      );
    case 'run': {
      const [a, b, c] = PLACES.map((p) => p * width);
      const d = `M-10 ${y + 26}C16 ${y + 26} ${a - 49} ${y + 8} ${a} ${y}S${b - 47} ${y - 34} ${b} ${y}S${c - 45} ${y + 34} ${c} ${y}S${width - 30} ${y - 30} ${width + 10} ${y - 34}`;
      const line = { d, fill: 'none', strokeLinecap: 'round' } as const;
      return (
        <>
          <Path {...line} stroke={color} strokeWidth={20} opacity={0.1} />
          <Path {...line} stroke={color} strokeWidth={12} opacity={0.22} />
          <Path {...line} stroke={color} strokeWidth={5} />
          <Path {...line} stroke="#e8f0ff" strokeWidth={1.6} />
        </>
      );
    }
    case 'crossfit':
      return PLACES.map((p) => {
        const x = p * width;
        return (
          <Path
            key={p} d={`M${x - 19} ${y - 26}C${x - 27} ${y - 62} ${x + 27} ${y - 62} ${x + 19} ${y - 26}`}
            fill="none" stroke={mix(color, colors.background, 0.55)} strokeWidth={9} strokeLinecap="round"
          />
        );
      });
    case 'home':
      return (
        <>
          <Path d={`M36 ${y - 26}C44 ${y + 44} ${width - 44} ${y + 44} ${width - 36} ${y - 26}`} fill="none" stroke={mix(color, colors.background, 0.35)} strokeWidth={4} />
          <Path d={`M33 ${y - 46}L37 ${y - 20}M${width - 33} ${y - 46}L${width - 37} ${y - 20}`} stroke={color} strokeWidth={9} strokeLinecap="round" />
        </>
      );
  }
}

/** Fundo liso e a volta de tracinhos. Trocar de dia anda do número antigo até o novo. */
export function Dial({ cx, share, color, order, plain = false }: { cx: number; share: number; color: string; order: number; /** Miolo quase sem cor: laranja com preto vira marrom. */ plain?: boolean }) {
  const { colors, dark, lift } = useTheme();
  const base = dark ? '#101214' : '#ffffff';
  const reduce = useReduceMotion();
  const fill = useSvgId('disco');
  // Um dia com treino acende pelo menos um tracinho.
  const target = share > 0 ? Math.min(TICKS, Math.max(1, Math.round(share * TICKS))) : 0;
  const lit = useSharedValue(reduce ? target : 0);
  useEffect(() => {
    lit.set(reduce ? target : withDelay(order * STAGGER, withTiming(target, { duration: TIME.trace, easing: Easing.out(Easing.cubic) })));
  }, [lit, order, reduce, target]);
  const on = useAnimatedProps(() => ({ d: ticks(cx, Math.round(lit.get())) }), [cx]);
  const line = { strokeWidth: 2.6, strokeLinecap: 'round', fill: 'none' } as const;
  return (
    <>
      <Defs>
        <RadialGradient id={fill}>
          <Stop offset="0" stopColor={mix(color, base, plain ? 0.94 : dark ? 0.74 : 0.82)} />
          <Stop offset="1" stopColor={base} />
        </RadialGradient>
      </Defs>
      <Circle cx={cx} cy={CENTER} r={R + 3} fill={colors.background} />
      <Circle cx={cx} cy={CENTER} r={R} fill={`url(#${fill})`} stroke={mix(color, colors.card, plain ? 0.25 : 0.55)} strokeWidth={1.5} />
      <G>
        <Path d={ticks(cx, TICKS)} stroke={dark ? '#30343a' : colors.glass} {...line} />
        <AnimatedPath d={ticks(cx, reduce ? target : 0)} animatedProps={on} stroke={lift(color, 0.15)} {...line} />
      </G>
    </>
  );
}

type Props = {
  discs: Disc[];
  modality: PlanModality;
  width: number;
  /** Abre o treino do dia, se houve. */
  onOpen?: () => void;
  /** Conecta as calorias, enquanto nenhuma fonte está ligada e o dia não tem nenhum número. */
  onConnect?: () => void;
};

/** Os três números do dia. A volta de cada círculo mostra quanto o dia chegou do melhor dos últimos 30. */
export function DayDiscs({ discs, modality, width, onOpen, onConnect }: Props) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { color } = modalities[modality];
  return (
    <View style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} aria-hidden>
        <Scene modality={modality} width={width} />
        {discs.map((d, i) => (
          <Dial key={d.label} cx={PLACES[i] * width} share={d.share} color={color} order={i} />
        ))}
      </Svg>
      {discs.map(({ label, value, unit, share, estimated }, i) => {
        const connect = label === 'Calorias' && value === null && onConnect !== undefined;
        const said = value === null ? 'sem número neste dia' : `${estimated ? value.replace('≈', 'cerca de') : value} ${unit}${share > 0 ? `, ${Math.round(share * 100)}% do seu melhor dia em ${BEST_OF}` : ''}`;
        const long = (value ?? '').length;
        const size = long > 5 ? 13 : long > 4 ? 15 : long > 3 ? 17 : 19;
        const inside: ReactNode = connect ? (
          <>
            <MaterialCommunityIcons name="heart-plus-outline" size={20} color={color} />
            <Text style={styles.unit} maxFontSizeMultiplier={1}>
              conectar
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.value, { fontSize: size, lineHeight: size + 4 }]} maxFontSizeMultiplier={1}>
              {value ?? '–'}
            </Text>
            {unit !== '' && value !== null && (
              <Text style={styles.unit} maxFontSizeMultiplier={1}>
                {unit}
              </Text>
            )}
          </>
        );
        const press = connect ? onConnect : onOpen;
        return (
          <Pressable
            key={label}
            style={({ pressed }) => [styles.disc, { left: PLACES[i] * width - SLOT / 2 }, pressed && styles.pressed]}
            onPress={press}
            disabled={!press}
            accessible
            accessibilityRole={press ? 'button' : undefined}
            accessibilityLabel={connect ? `Calorias: conectar o ${SOURCE}` : `${label}: ${said}${press ? '. Abrir o treino' : ''}`}>
            <View style={styles.center}>{inside}</View>
            <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const SLOT = 92;

const useStyles = themed(({ colors, dark }) => ({
  disc: { position: 'absolute', top: CENTER - R, width: SLOT, alignItems: 'center' },
  pressed: { opacity: 0.6 },
  center: { width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: fonts.title, letterSpacing: -0.5, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 10, lineHeight: 12, color: dark ? '#b9bec4' : colors.textSecondary },
  label: { marginTop: 6, fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
}));
