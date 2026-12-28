import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { Spot } from '@/components/hold/drop';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, mix, themed, useTheme } from '@/theme';
import { cardioLine, kmLabel, minutesText, type lastCardio } from '@/workouts/cardio';
import { relativeDay } from '@/workouts/describe';
import { clockText, type LiveItem, type Timer } from '@/workouts/live';
import { Thumb } from '../thumb';
import type { Editing } from './exercise-card';
import { HOLD_MS, HoldToMove } from './reorder';
import { useTimer } from './use-timer';

const DIAL = 212;
const STROKE = 13;
const R = (DIAL - STROKE) / 2;
const AROUND = 2 * Math.PI * R;

/** O tempo que falta e, passado o combinado, quanto a mais. */
function Dial({ timer, color, onGoal }: { timer: Timer; color: string; onGoal: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ms = useTimer(timer);
  const goal = timer.goalS * 1000;
  const over = ms >= goal;
  // Arredonda para cima: o zero só aparece quando acabou.
  const clock = over ? `+${clockText(ms - goal)}` : clockText(Math.ceil((goal - ms) / 1000) * 1000);
  const share = Math.min(1, ms / goal);
  return (
    <Pressable
      style={styles.dial} onPress={onGoal} accessibilityRole="button"
      accessibilityLabel={`${over ? 'Tempo a mais' : 'Falta'}: ${clock}, de ${minutesText(timer.goalS)}. Mudar o tempo`}>
      <Svg width={DIAL} height={DIAL} style={StyleSheet.absoluteFill}>
        <Circle cx={DIAL / 2} cy={DIAL / 2} r={R} stroke={mix(color, colors.background, 0.8)} strokeWidth={STROKE} fill="none" />
        {share > 0 && (
          <Circle
            cx={DIAL / 2} cy={DIAL / 2} r={R} stroke={color} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeDasharray={`${AROUND * share} ${AROUND}`}
            transform={`rotate(-90 ${DIAL / 2} ${DIAL / 2})`}
          />
        )}
      </Svg>
      <Text style={styles.clock} numberOfLines={1} maxFontSizeMultiplier={1}>
        {clock}
      </Text>
      <Text style={styles.goal} maxFontSizeMultiplier={1.1}>
        {[`de ${minutesText(timer.goalS)}`, timer.goalM && kmLabel(timer.goalM)].filter(Boolean).join(' · ')}
      </Text>
    </Pressable>
  );
}

type Props = {
  item: LiveItem;
  timer: Timer;
  /** O lugar dele no treino. */
  at: number;
  last: ReturnType<typeof lastCardio>;
  now: Date;
  /** É a vez dele. */
  turn: boolean;
  editing: Editing | null;
  color: string;
  drag: SharedValue<number>;
  onGrab: (y: number) => void;
  onRelease: (done: boolean) => void;
  onStart: () => void;
  onPause: () => void;
  onNudge: (minutes: number) => void;
  /** Escolher o tempo na roda. */
  onGoal: () => void;
  /** Terminou ou, já terminado, ainda não acabou. */
  onCheck: () => void;
  onDistance: () => void;
  /** Onde a distância está, a partir do alto do cartão: o teclado não pode tapar. */
  onDistanceAt: (y: number) => void;
  onMenu: (spot: Spot) => void;
  onOpen: () => void;
  onReturn: () => void;
};

/** Um cardio do treino: o relógio no lugar da tabela de séries. */
export function CardioCard({
  item, timer, at, last, now, turn, editing, color, drag, onGrab, onRelease, onStart, onPause, onNudge, onGoal, onCheck, onDistance, onDistanceAt, onMenu, onOpen, onReturn,
}: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const soft = mix(color, colors.background, 0.82);
  const { done } = item.sets[0];
  const running = timer.since !== null;
  const begun = running || timer.ms > 0;
  /** Longe da vez, o cartão mostra só quanto tempo é. */
  const open = !done && !item.skipped && (turn || begun);
  const typing = editing?.item === at;
  const typed = typing ? editing.typed : null;
  const distance = typed !== null ? `${typed || '0'} km` : timer.meters ? kmLabel(timer.meters) : 'opcional';

  const nudge = (minutes: number) => (
    <Tap style={[styles.nudge, { backgroundColor: soft }]} onPress={() => onNudge(minutes)} accessibilityLabel={minutes > 0 ? 'Mais 1 minuto' : 'Menos 1 minuto'}>
      <Text style={styles.nudgeText} maxFontSizeMultiplier={1.1}>
        {minutes > 0 ? '+1 min' : '−1 min'}
      </Text>
    </Tap>
  );

  return (
    <View style={[styles.card, { borderColor: turn ? color : mix(color, colors.background, 0.72) }]}>
      <View style={styles.top}>
        <HoldToMove drag={drag} onGrab={onGrab} onRelease={onRelease}>
          <Pressable
            style={styles.who} onPress={onOpen} onLongPress={() => {}} delayLongPress={HOLD_MS} accessibilityRole="button" accessibilityLabel={`Como se faz: ${item.name}`}
            accessibilityHint="Para mudar a ordem, use as opções do exercício">
            <Thumb name={item.name} color={color} />
            <View style={styles.flex}>
              <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                {item.name}
              </Text>
              <Text style={styles.last} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {last ? `${relativeDay(last.at, now)}: ${cardioLine(last.cardio)}` : 'Primeira vez'}
              </Text>
            </View>
          </Pressable>
        </HoldToMove>
        <Pressable style={styles.menu} onPress={(e) => onMenu({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} accessibilityRole="button" accessibilityLabel={`Opções de ${item.name}`}>
          <MaterialCommunityIcons name="dots-vertical" size={24} color={colors.textSecondary} />
        </Pressable>
      </View>

      {item.skipped && (
        <Tap style={[styles.wide, { backgroundColor: soft }]} onPress={onReturn} accessibilityLabel={`${item.name}: pulado hoje. Voltar a fazer`}>
          <MaterialCommunityIcons name="undo" size={18} color={colors.text} />
          <Text style={styles.wideText}>Pulado hoje. Voltar a fazer</Text>
        </Tap>
      )}

      {open && (
        <>
          <Dial timer={timer} color={color} onGoal={onGoal} />
          <View style={styles.controls}>
            {nudge(-1)}
            <Tap style={[styles.play, { backgroundColor: color }]} onPress={running ? onPause : onStart} accessibilityLabel={running ? 'Pausar o cardio' : begun ? 'Continuar o cardio' : 'Começar o cardio'}>
              <MaterialCommunityIcons name={running ? 'pause' : 'play'} size={32} color={colors.onColor} />
            </Tap>
            {nudge(1)}
          </View>
        </>
      )}

      {!open && !item.skipped && !done && (
        <View style={styles.short}>
          <Pressable style={styles.time} onPress={onGoal} accessibilityRole="button" accessibilityLabel={`${minutesText(timer.goalS)}. Mudar o tempo`}>
            <MaterialCommunityIcons name="timer-outline" size={19} color={lift(color, 0.45)} />
            <Text style={styles.value} maxFontSizeMultiplier={1.1}>
              {[minutesText(timer.goalS), timer.goalM && kmLabel(timer.goalM)].filter(Boolean).join(' · ')}
            </Text>
          </Pressable>
          <Tap style={[styles.begin, { backgroundColor: soft }]} onPress={onStart} accessibilityLabel={`Começar ${item.name}`}>
            <MaterialCommunityIcons name="play" size={19} color={colors.text} />
            <Text style={styles.wideText} maxFontSizeMultiplier={1.1}>
              Começar
            </Text>
          </Tap>
        </View>
      )}

      {done && (
        <View style={[styles.short, styles.made, { backgroundColor: mix(color, colors.background, 0.72) }]}>
          <Text style={[styles.value, styles.flex]} accessibilityLabel={`Feito: ${minutesText(timer.ms / 1000)}`} maxFontSizeMultiplier={1.1}>
            {minutesText(timer.ms / 1000)}
          </Text>
          {nudge(-1)}
          {nudge(1)}
          <Pressable style={styles.check} onPress={onCheck} accessibilityRole="checkbox" aria-checked accessibilityLabel={`${item.name} feito`}>
            <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(10)} style={[styles.box, { backgroundColor: color }]}>
              <MaterialCommunityIcons name="check-bold" size={20} color={colors.onColor} />
            </Animated.View>
          </Pressable>
        </View>
      )}

      {(open || done) && (
        <Pressable
          style={styles.distance} onLayout={(e) => onDistanceAt(e.nativeEvent.layout.y)} onPress={onDistance} accessibilityRole="button"
          accessibilityLabel={`Distância: ${timer.meters ? kmLabel(timer.meters) : 'opcional'}. Mudar`}>
          <Text style={[styles.distanceText, styles.flex]} maxFontSizeMultiplier={1.2}>
            Distância
          </Text>
          <View style={[styles.field, { borderColor: typing ? color : mix(color, colors.background, 0.6) }, typing && { backgroundColor: soft }]}>
            <Text style={[styles.fieldText, Boolean(timer.meters || typed) && styles.lit]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {distance}
            </Text>
          </View>
        </Pressable>
      )}

      {open && (
        <Tap style={[styles.wide, { backgroundColor: begun ? color : soft }]} onPress={onCheck}>
          <MaterialCommunityIcons name="check-bold" size={18} color={begun ? colors.onColor : colors.text} />
          <Text style={[styles.wideText, begun && { color: colors.onColor }]}>{begun ? 'Terminei o cardio' : 'Já fiz'}</Text>
        </Tap>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: 26, borderWidth: 1.5, backgroundColor: colors.panel, paddingHorizontal: 10, paddingVertical: 12 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  name: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  last: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  menu: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -6 },
  dial: { width: DIAL, height: DIAL, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  clock: { fontFamily: fonts.title, fontSize: 48, lineHeight: 56, letterSpacing: -1, color: colors.text, fontVariant: ['tabular-nums'] },
  goal: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, marginTop: 14 },
  play: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  nudge: { height: MIN_TOUCH, borderRadius: 22, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  nudgeText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  short: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, minHeight: 52 },
  made: { borderRadius: 16, paddingLeft: 14, paddingRight: 4 },
  time: { flex: 1, minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6 },
  value: { fontFamily: fonts.title, fontSize: 19, color: colors.text },
  begin: { flexDirection: 'row', alignItems: 'center', gap: 6, height: MIN_TOUCH, borderRadius: 22, paddingLeft: 13, paddingRight: 18 },
  check: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  box: { width: MIN_TOUCH, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  distance: { flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: 8, paddingLeft: 6 },
  distanceText: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  field: { minWidth: 104, height: MIN_TOUCH, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  fieldText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary },
  lit: { fontFamily: fonts.title, fontSize: 17, color: colors.text },
  wide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 24, marginTop: 6 },
  wideText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
}));
