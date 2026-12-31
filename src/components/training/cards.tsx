import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { CountUp } from '@/components/count-up';
import { Flame } from '@/components/onboarding/art';
import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Tap } from '@/components/tap';
import { formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { FIRST, PHONE, SOURCE } from '@/lib/steps/device';
import { streak, weekGrid } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, mix, themed, useTheme } from '@/theme';
import { count } from '@/workouts/describe';
import { toneOf } from '@/workouts/more-sports';

export const HEIGHT = 118;
const FEET = 10;
/** Dez pegadas acesas: um número redondo para o desenho, não uma recomendação de saúde. */
const FULL = 10_000;
const FIRE = '#ff7a2e';

/** Fundo do cartão: a cor entra pelo canto de cima. O quadro por fora é que preenche: no iPhone, 100% no desenho desconta as margens do cartão. */
export function Wash({ from, to }: { from: string; to: string }) {
  const id = useSvgId('cartao');
  return (
    <View style={StyleSheet.absoluteFill} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Pegadas, uma a uma, como em uma trilha. */
function Trail({ lit, color }: { lit: number; color: string }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const size = useWindowDimensions().width < 380 ? 11.5 : 14;
  return (
    <View style={styles.trail} aria-hidden>
      {Array.from({ length: FEET }, (_, i) => (
        <Animated.View key={i} entering={reduce ? undefined : FadeInUp.duration(180).delay(200 + i * 45)}>
          <MaterialCommunityIcons
            name="foot-print" size={size} color={i < lit ? lift(color, 0.2) : mix(color, colors.background, 0.62)}
            style={{ transform: [{ translateY: i % 2 ? 3 : -3 }, { rotate: '90deg' }, { scaleX: i % 2 ? 1 : -1 }] }}
          />
        </Animated.View>
      ))}
    </View>
  );
}

/** O número de passos: ainda lendo (`undefined`), sem registro neste dia (`null`) ou a contagem. `off`: nada ligado. */
export type Steps = number | null | undefined | 'off';

/** Passos do dia, na cor do tipo de treino. Sem nenhuma fonte ligada, o toque abre a tela de permissão do celular; com uma, as Configurações. */
export function StepsCard({ steps, color, onPress, flat = false }: { steps: Steps; color: string; onPress: () => void; /** Sem a cor no fundo: laranja com preto vira marrom. */ flat?: boolean }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const n = typeof steps === 'number' ? steps : null;
  const said = steps === 'off' ? `conectar o ${FIRST[0] === 'health' ? SOURCE : PHONE}` : steps === undefined ? 'lendo' : n === null ? 'sem registro neste dia' : formatNumber(n);
  return (
    <View style={styles.half}>
      <Tap style={[styles.box, { borderColor: mix(color, colors.card, 0.45) }]} onPress={onPress} accessibilityLabel={`Passos: ${said}`}>
        <Wash from={mix(color, colors.card, flat ? 0.97 : 0.58)} to={mix(color, colors.card, flat ? 1 : 0.82)} />
        <View style={styles.head}>
          <MaterialCommunityIcons name="shoe-print" size={17} color={lift(color, 0.35)} />
          <Text style={styles.title}>Passos</Text>
        </View>
        {steps === 'off' ? (
          <Text style={styles.connect} maxFontSizeMultiplier={1.2}>
            Conectar
          </Text>
        ) : n === null ? (
          <Text style={styles.steps}>{steps === undefined ? ' ' : '–'}</Text>
        ) : (
          <CountUp to={n} format={(k) => formatNumber(k)} style={styles.steps} />
        )}
        <Trail lit={n === null ? 0 : Math.min(FEET, Math.round((n / FULL) * FEET))} color={color} />
      </Tap>
    </View>
  );
}

/** A chama, os dias seguidos e a semana em sete pontos, cada um na cor do treino. Conta todos os tipos. */
export function StreakMini({ activities, now, flat = false }: { activities: Activity[]; now: Date; flat?: boolean }) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { days } = streak(activities, now);
  const week = weekGrid(activities, now);
  const narrow = useWindowDimensions().width < 370;
  return (
    <View style={styles.half}>
      <Tap
        style={[styles.box, { borderColor: mix(FIRE, colors.card, 0.66) }]}
        onPress={() => router.push('/sequencia')}
        accessibilityLabel={`Sequência: ${count(days, 'dia seguido', 'dias seguidos')}. Nesta semana, ${count(week.filter((d) => d.modality).length, 'dia de treino', 'dias de treino')}. Abrir a Sequência`}>
        <Wash from={mix(FIRE, colors.card, flat ? 0.97 : 0.74)} to={mix(FIRE, colors.card, flat ? 1 : 0.9)} />
        <Text style={styles.title}>Sequência</Text>
        <View style={[styles.row, narrow && styles.tight]}>
          <View style={[styles.flame, days === 0 && styles.off]}>
            <Flame size={narrow ? 38 : 50} />
          </View>
          <View style={styles.chart}>
            <View style={styles.streak}>
              <Text style={[styles.count, days > 99 && styles.small]} maxFontSizeMultiplier={1.1}>
                {days}
              </Text>
              <Text style={styles.unit} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {days === 1 ? 'dia' : 'dias'}
              </Text>
            </View>
            <View style={styles.week} aria-hidden>
              {week.map((d, i) => (
                <Animated.View
                  key={i} entering={reduce ? undefined : FadeInDown.duration(220).delay(250 + i * 45)}
                  style={[styles.dot, { backgroundColor: d.modality ? toneOf({ modality: d.modality, sport: d.sport }, theme) : mix(FIRE, colors.card, d.future ? 0.72 : 0.5) }, d.today && styles.today]}
                />
              ))}
            </View>
          </View>
        </View>
      </Tap>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  /** Metade certa da linha, seja qual for o texto. */
  half: { flex: 1, minWidth: 0 },
  box: { height: HEIGHT, borderRadius: 22, borderWidth: 1, paddingVertical: 13, paddingHorizontal: 14, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, color: colors.text },
  steps: { marginTop: 7, fontFamily: fonts.title, fontSize: 28, lineHeight: 33, letterSpacing: -0.5, color: colors.text, fontVariant: ['tabular-nums'] },
  connect: { marginTop: 7, fontFamily: fonts.title, fontSize: 21, lineHeight: 33, color: colors.text },
  trail: { flexDirection: 'row', marginTop: 12 },
  row: { flexDirection: 'row', gap: 10, marginTop: 5 },
  tight: { gap: 7 },
  flame: { marginLeft: -3, marginTop: 2 },
  off: { opacity: 0.4 },
  chart: { flex: 1, minWidth: 0 },
  /** Na altura e no tamanho do número de passos, ao lado. */
  streak: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 },
  count: { fontFamily: fonts.title, fontSize: 28, lineHeight: 33, letterSpacing: -0.5, color: colors.text },
  small: { fontSize: 22 },
  unit: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.soft },
  /** Os sete pontos se ajustam à largura do cartão. */
  week: { height: 25, flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  dot: { flex: 1, maxWidth: 10, aspectRatio: 1, borderRadius: 5 },
  today: { transform: [{ scale: 1.25 }] },
}));
