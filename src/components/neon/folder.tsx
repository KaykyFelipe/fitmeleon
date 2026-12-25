import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { fonts, mix, useTheme, type WorkoutModality } from '@/theme';

/** A orelha tem a forma do esporte: halter, relevo do percurso, alça de kettlebell ou telhado. */
const EAR: Record<WorkoutModality, string> = {
  gym: 'M0 26V10Q0 7 3 7H6Q9 7 9 10V26ZM11 26V3Q11 0 14 0H21Q24 0 24 3V26ZM24 9H70V15H24ZM70 26V3Q70 0 73 0H80Q83 0 83 3V26ZM85 26V10Q85 7 88 7H91Q94 7 94 10V26Z',
  run: 'M-6 24C10 24 14 5 28 5C40 5 42 15 52 12C61 9 60 0 72 0C86 0 84 24 100 24Z',
  crossfit: 'M12 24C0 5 12 0 24 0H68C80 0 92 5 80 24ZM30 24C25 12 29 9 34 9H58C63 9 67 12 62 24Z',
  home: 'M-2 24L42 1.5Q46 -.5 50 1.5L64 8.6V3H74V13.8L94 24Z',
};
const EAR_WIDTH = 94;
/** Onde o corpo da pasta começa, embaixo da orelha. */
const BODY = 20;
const RADIUS = 18;
/** Até onde a frente tomba. */
const OPEN_ANGLE = -62;

/** Quanto do fundo escuro entra na cor. Quanto mais atrás na pilha, mais escura. */
const FACE = [0, 0.3, 0.52, 0.62, 0.68, 0.73, 0.77];
const BACK = [0.16, 0.38, 0.62, 0.7, 0.75, 0.79, 0.82];

/** O esporte, grande e apagado, na frente da pasta e nos cartões da aba Treinos. */
export function Mark({ modality, size }: { modality: WorkoutModality; size: number }) {
  const { colors } = useTheme();
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  // O percurso passa dos 120 do desenho. A folga em volta evita um corte reto nele e não muda o lugar que a marca ocupa.
  const side = (-34 * size) / 120;
  const edge = (-10 * size) / 120;
  return (
    <Svg width={size - side * 2} height={size - edge * 2} viewBox="-34 -10 188 140" style={{ marginHorizontal: side, marginVertical: edge }}>
      <G stroke={colors.onColor} opacity={0.13}>
        {modality === 'gym' && (
          <>
            <Circle cx={60} cy={60} r={54} fill="none" strokeWidth={13} />
            <Circle cx={60} cy={60} r={29} fill="none" strokeWidth={7} />
            <Circle cx={60} cy={60} r={3.5} fill="none" strokeWidth={7} />
          </>
        )}
        {modality === 'run' && <Path d="M-20 104C10 104 6 66 34 64S66 92 84 74S70 22 104 14S134 26 146 8" strokeWidth={11} {...line} />}
        {modality === 'crossfit' && (
          <>
            <Path d="M36 52C16 6 104 6 84 52" strokeWidth={13} {...line} />
            <Circle cx={60} cy={82} r={19} fill="none" strokeWidth={38} />
          </>
        )}
        {modality === 'home' && <Path d="M4 62L60 14L116 62M20 56V118H100V56M48 118V84H72V118" strokeWidth={11} {...line} />}
      </G>
    </Svg>
  );
}

type Side = 0 | 1 | 2;

/** Distância da orelha até a borda esquerda da pasta. */
const earLeft = (side: Side, width: number) => [18, (width - EAR_WIDTH) * 0.64, width - EAR_WIDTH - 18][side];

type Props = {
  name: string;
  /** "5 exercícios · há 3 dias", na pasta da frente. */
  meta?: string;
  /** "5 exercícios", ao lado do nome, nas pastas de trás. */
  note?: string;
  modality: WorkoutModality;
  width: number;
  height: number;
  /** Lugar na pilha: 0 é a da frente, com a cor cheia, papéis e marca do esporte. */
  depth?: number;
  /** Lugar da orelha: 0 à esquerda, 1 depois do meio, 2 à direita. */
  side?: Side;
  /** Pasta que ainda não existe: só um convite, apagada. */
  ghost?: boolean;
  /** Espaço livre à direita do texto, para um botão por cima. */
  gap?: number;
  nameSize?: number;
  /** 0 fechada, 1 aberta. */
  open?: SharedValue<number>;
  /** Papéis: ficam entre o fundo e a frente. */
  children?: ReactNode;
};

/** A pasta de uma ficha. A frente tomba presa pela borda de baixo e solta a luz de dentro. */
export function Folder({ name, meta, note, modality, width, height, depth = 0, side = 2, ghost = false, gap = 0, nameSize, open, children }: Props) {
  const { colors, shadow, modalities } = useTheme();
  const { color } = modalities[modality];
  const glow = useSvgId('luz');
  const closed = useSharedValue(0);
  const p = open ?? closed;
  const first = depth === 0;
  const last = FACE.length - 1;
  const face = mix(color, colors.background, ghost ? 0.8 : FACE[Math.min(depth, last)]);
  const back = mix(color, colors.background, ghost ? 0.72 : BACK[Math.min(depth, last)]);
  const ink = first && !ghost ? colors.onColor : colors.text;
  const ear = earLeft(side, width);
  const papers = first && !ghost;

  // A frente nunca passa de fechada: inclinada para trás, por pouco que seja, o iPhone a desenha atrás do fundo e dos papéis, e ela some.
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: width * 4.4 }, { rotateX: `${interpolate(p.get(), [0, 1, 1.3], [0, OPEN_ANGLE, OPEN_ANGLE - 7], 'clamp')}deg` }],
  }));
  /** A pilha de papéis fechada some enquanto eles saem em leque. */
  const stack = useAnimatedStyle(() => ({ opacity: interpolate(p.get(), [0.1, 0.5], [1, 0], 'clamp') }));
  const inside = useAnimatedStyle(() => ({ opacity: interpolate(p.get(), [0, 0.35, 1], [0, 0.5, 1], 'clamp') }));

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path d={EAR[modality]} transform={`translate(${ear} 0)`} fill={back} fillRule="evenodd" />
        <Rect y={BODY} width={width} height={height - BODY} rx={RADIUS} fill={back} />
      </Svg>

      {papers && (
        <Animated.View style={[StyleSheet.absoluteFill, stack]}>
          <Svg width={width} height={70}>
            <Rect x={16} y={25} width={width - 34} height={40} rx={7} fill="#dcd8e6" transform={`rotate(-0.7 ${width / 2} 30)`} />
            <Rect x={13} y={28} width={width - 28} height={40} rx={7} fill="#ffffff" />
          </Svg>
        </Animated.View>
      )}

      {open && (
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
      )}

      {children}

      <Animated.View
        style={[styles.front, { top: papers ? 35 : 31, backgroundColor: face, boxShadow: `0 -2px 5px ${shadow(0.28)}, inset 0 1px 0 rgba(255, 255, 255, ${papers ? 0.45 : 0.16})` }, front]}>
        {papers && (
          <View style={styles.mark}>
            <Mark modality={modality} size={height < 180 ? 136 : 170} />
          </View>
        )}
        <View style={[styles.line, { marginTop: first ? 20 : 7, marginRight: gap }]}>
          <Text
            style={[first ? styles.name : styles.peek, nameSize !== undefined && { fontSize: nameSize, lineHeight: nameSize * 1.2 }, { color: ink }]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}>
            {name}
          </Text>
          {!first && note && (
            <Text style={[styles.note, { color: ink }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {note}
            </Text>
          )}
        </View>
        {first && meta && (
          <Text style={[styles.meta, { color: ink, marginRight: gap }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {meta}
          </Text>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { position: 'absolute', left: '-12%', right: '-12%', pointerEvents: 'none' },
  front: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: RADIUS, paddingHorizontal: 18, overflow: 'hidden', transformOrigin: '50% 100%' },
  mark: { position: 'absolute', right: -14, top: -4 },
  name: { fontFamily: fonts.title, fontSize: 25, lineHeight: 30, letterSpacing: -0.3, flexShrink: 1 },
  /** O nome cede espaço; a contagem fica sempre inteira. */
  line: { flexDirection: 'row', alignItems: 'baseline', gap: 9 },
  peek: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 21, flexShrink: 1 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, opacity: 0.72 },
  meta: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, marginTop: 7, opacity: 0.8 },
});
