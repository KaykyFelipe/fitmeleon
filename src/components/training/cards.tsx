import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { CountUp } from '@/components/count-up';
import { Flame } from '@/components/onboarding/art';
import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { FIRST, PHONE, SOURCE } from '@/lib/steps/device';
import { streak } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, mix, themed, useTheme } from '@/theme';
import { weekCounts } from '@/workouts/day';
import { count } from '@/workouts/describe';

const HEIGHT = 118;
const FEET = 10;
/** Dez pegadas acesas: um número redondo para o desenho, não uma recomendação de saúde. */
const FULL = 10_000;
const FIRE = '#ff7a2e';
const BAR = 25;

/** Fundo do cartão: a cor entra pelo canto de cima. O quadro por fora é que preenche: no iPhone, 100% no desenho desconta as margens do cartão. */
function Wash({ from, to }: { from: string; to: string }) {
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
  const size = useWindowDimensions().width < 360 ? 11 : 14;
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
export function StepsCard({ steps, color, onPress }: { steps: Steps; color: string; onPress: () => void }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const n = typeof steps === 'number' ? steps : null;
  const said = steps === 'off' ? `conectar o ${FIRST[0] === 'health' ? SOURCE : PHONE}` : steps === undefined ? 'lendo' : n === null ? 'sem registro neste dia' : n.toLocaleString('pt-BR');
  return (
    <View style={styles.half}>
      <Tap style={[styles.box, { borderColor: mix(color, colors.card, 0.45) }]} onPress={onPress} accessibilityLabel={`Passos: ${said}`}>
        <Wash from={mix(color, colors.card, 0.58)} to={mix(color, colors.card, 0.82)} />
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
          <CountUp to={n} format={(k) => k.toLocaleString('pt-BR')} style={styles.steps} />
        )}
        <Trail lit={n === null ? 0 : Math.min(FEET, Math.round((n / FULL) * FEET))} color={color} />
      </Tap>
    </View>
  );
}

/** A chama, o número de semanas seguidas e os treinos das últimas oito em barrinhas. Conta todos os tipos de treino. */
export function StreakMini({ activities, now }: { activities: Activity[]; now: Date }) {
  const { colors, dark } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { weeks } = streak(activities, now);
  const bars = weekCounts(activities, now);
  const most = Math.max(4, ...bars);
  const id = useSvgId('fogo');
  const narrow = useWindowDimensions().width < 370;
  return (
    <View style={styles.half}>
      <Tap
        style={[styles.box, { borderColor: mix(FIRE, colors.card, 0.66) }]}
        onPress={() => router.push('/sequencia')}
        accessibilityLabel={`Sequência: ${count(weeks, 'semana seguida', 'semanas seguidas')}. Treinos nas últimas ${bars.length} semanas: ${bars.join(', ')}. Abrir a Sequência`}>
        <Wash from={mix(FIRE, colors.card, 0.74)} to={mix(FIRE, colors.card, 0.9)} />
        <Text style={styles.title}>Sequência</Text>
        <View style={[styles.row, narrow && styles.tight]}>
          <View style={[styles.flame, weeks === 0 && styles.off]}>
            <Flame size={narrow ? 38 : 50} />
          </View>
          <View style={styles.chart}>
            <View style={styles.weeks}>
              <Text style={[styles.count, weeks > 99 && styles.small]} maxFontSizeMultiplier={1.1}>
                {weeks}
              </Text>
              <Text style={styles.unit} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {weeks === 1 ? 'semana' : narrow && weeks > 9 ? 'sem.' : 'semanas'}
              </Text>
            </View>
            <View style={styles.bars} aria-hidden>
              {bars.map((n, i) => {
                const height = n === 0 ? 3 : 6 + (n / most) * (BAR - 6);
                const last = i === bars.length - 1;
                return (
                  <Animated.View key={i} style={styles.bar} entering={reduce ? undefined : FadeInDown.duration(220).delay(250 + i * 45)}>
                    <Svg width="100%" height={height}>
                      <Defs>
                        <LinearGradient id={`${id}${i}`} x1="0" y1="0" x2="0" y2="1">
                          <Stop offset="0" stopColor={last ? '#ffd35c' : dark ? '#a5642a' : '#f0b984'} />
                          <Stop offset="1" stopColor={last ? '#ff5140' : dark ? '#7a4a20' : '#dd9a5f'} />
                        </LinearGradient>
                      </Defs>
                      <Rect width="100%" height={height} rx={n === 0 ? 1.5 : 3} fill={n === 0 ? (dark ? '#5a3c22' : '#f0d3b8') : `url(#${id}${i})`} />
                    </Svg>
                  </Animated.View>
                );
              })}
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
  weeks: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 },
  count: { fontFamily: fonts.title, fontSize: 28, lineHeight: 33, letterSpacing: -0.5, color: colors.text },
  small: { fontSize: 22 },
  unit: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.soft },
  bars: { height: BAR, flexDirection: 'row', alignItems: 'flex-end', gap: 3.5, marginTop: 4 },
  /** As barras se ajustam à largura do cartão, até 7 pontos cada uma. */
  bar: { flex: 1, maxWidth: 7 },
}));
