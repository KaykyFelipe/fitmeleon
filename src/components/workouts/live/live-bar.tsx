import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, Vibration, View } from 'react-native';
import Animated, { cancelAnimation, SlideOutDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Glass, type Target } from '@/components/glass';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { fonts, GLIDE, themed, TIME, useTheme } from '@/theme';
import { allSets, clockText, doneSets, elapsedMs, endRest, turn, type LiveSession } from '@/workouts/live';
import { useLiveSession, useMinimized } from '@/workouts/live-store';
import { CancelDialog } from './cancel-dialog';

const HEIGHT = 64;
/** Quanto a barra ocupa em cima das abas, com a folga. */
export const LIVE_BAR = HEIGHT + 10;
const BUTTON = 48;
const STROKE = 3;
const R = (BUTTON - STROKE) / 2;
const AROUND = 2 * Math.PI * R;
/** A barra sobe quando a tela do treino já desceu quase toda. */
const WAIT_MS = 200;

/** O treino minimizado, em cima das abas: o relógio, o que vem agora, abrir e cancelar. */
export function LiveBar({ bottom, target }: { bottom: number; target?: Target }) {
  const { user } = useAuth();
  const { session, apply, clear } = useLiveSession(user?.uid);
  const minimized = useMinimized();
  return minimized && session && <Bar session={session} bottom={bottom} target={target} apply={apply} onDiscard={clear} />;
}

/** Um ponto que respira: o relógio está andando. */
function Beat({ color, still }: { color: string; still: boolean }) {
  const styles = useStyles();
  const beat = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    beat.set(withRepeat(withTiming(1, { duration: 900 }), -1, true));
    return () => cancelAnimation(beat);
  }, [beat, still]);
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.get() * 1.1 }], opacity: 0.45 - beat.get() * 0.3 }));
  return (
    <View style={styles.beat}>
      {!still && <Animated.View style={[styles.dot, styles.halo, { backgroundColor: color }, halo]} />}
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
}

type Props = { session: LiveSession; bottom: number; target?: Target; apply: (step: (s: LiveSession) => LiveSession) => void; onDiscard: () => void };

function Bar({ session, bottom, target, apply, onDiscard }: Props) {
  const { colors, modalities } = useTheme();
  const { color } = modalities.gym;
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [asking, setAsking] = useState(false);
  const [now, setNow] = useState(Date.now);

  // Sobe de baixo da tela, por trás das abas. Sem transparência no caminho: o vidro do iPhone não aceita.
  const away = bottom + HEIGHT;
  const down = useSharedValue(reduce ? 0 : away);
  useEffect(() => {
    if (!reduce) down.set(withDelay(WAIT_MS, withSpring(0, GLIDE)));
  }, [down, reduce]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }] }));

  const { rest, pausedAt, phase } = session;
  const paused = pausedAt !== null;
  const tick = useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    // Com a tela do treino fechada, é a barra que avisa que o descanso acabou.
    if (!rest || typeof rest.left === 'number' || time < rest.endsAt) return;
    if (time - rest.endsAt < 3000) Vibration.vibrate(400);
    apply(endRest);
  });
  useEffect(() => {
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, []);

  const left = rest && (rest.left ?? Math.max(0, rest.endsAt - now));
  const next = turn(session);
  const line =
    phase === 'end' ? 'Falta salvar' : paused ? 'Pausado' : left !== null ? `Descanso ${clockText(Math.ceil(left / 1000) * 1000)}` : next ? session.items[next.item].name : 'Todas as séries feitas';
  const clock = clockText(elapsedMs(session, phase === 'end' ? (session.lastAt ?? now) : now));
  const share = doneSets(session) / Math.max(1, allSets(session));
  const open = () => router.navigate('/treino-ao-vivo');

  return (
    <Animated.View style={[styles.place, { bottom }]} exiting={reduce ? undefined : SlideOutDown.duration(TIME.fade)}>
      <Animated.View style={[styles.bar, rise]}>
        <Glass radius={HEIGHT / 2} target={target} />
        <View style={styles.wash}>
          <Light color={color} />
          {rest && left !== null && (
            <Animated.View
              style={[
                styles.rest, { backgroundColor: `${color}40`, width: `${Math.min(1, left / 1000 / rest.total) * 100}%` },
                !reduce && { transitionProperty: 'width', transitionDuration: 250, transitionTimingFunction: 'linear' },
              ]}
            />
          )}
        </View>
        <View style={styles.main}>
          <Tap onPress={open} accessibilityLabel={`Treino em andamento, ${clock}. ${line}. Abrir`}>
            <View style={styles.touch}>
              <View style={styles.round}>
                <Svg width={BUTTON} height={BUTTON} style={StyleSheet.absoluteFill}>
                  <Circle cx={BUTTON / 2} cy={BUTTON / 2} r={R} stroke={`${color}33`} strokeWidth={STROKE} fill="none" />
                  {share > 0 && (
                    <Circle
                      cx={BUTTON / 2} cy={BUTTON / 2} r={R} stroke={color} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeDasharray={`${AROUND * share} ${AROUND}`}
                      transform={`rotate(-90 ${BUTTON / 2} ${BUTTON / 2})`}
                    />
                  )}
                </Svg>
                <MaterialCommunityIcons name="chevron-up" size={28} color={colors.text} />
              </View>
              <View style={styles.words}>
                <View style={styles.line}>
                  <Beat color={color} still={reduce || paused || phase === 'end'} />
                  <Text style={styles.title} maxFontSizeMultiplier={1.15}>
                    Treino
                  </Text>
                  <Text style={styles.clock} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                    {clock}
                  </Text>
                </View>
                <Text style={styles.next} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {line}
                </Text>
              </View>
            </View>
          </Tap>
        </View>
        <Tap style={[styles.round, styles.trash]} onPress={() => setAsking(true)} accessibilityLabel="Cancelar treino">
          <MaterialCommunityIcons name="trash-can-outline" size={24} color={colors.danger} />
        </Tap>
      </Animated.View>
      {asking && (
        <CancelDialog
          session={session} color={color} onClose={() => setAsking(false)}
          onDiscard={() => {
            setAsking(false);
            onDiscard();
          }}
        />
      )}
    </Animated.View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  place: { position: 'absolute', left: 16, right: 16, alignItems: 'center', pointerEvents: 'box-none' },
  bar: {
    width: '100%', maxWidth: 560, height: HEIGHT, flexDirection: 'row', alignItems: 'center', paddingHorizontal: (HEIGHT - BUTTON) / 2, borderRadius: HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline, boxShadow: `0 10px 28px ${shadow(0.35)}`,
  },
  wash: { ...StyleSheet.absoluteFill, borderRadius: HEIGHT / 2, overflow: 'hidden', pointerEvents: 'none' },
  rest: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  main: { flex: 1, minWidth: 0 },
  touch: { flexDirection: 'row', alignItems: 'center', gap: 12, height: HEIGHT },
  round: { width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: 'center', justifyContent: 'center' },
  trash: { backgroundColor: colors.veil },
  words: { flex: 1, minWidth: 0, gap: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  beat: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  halo: { position: 'absolute' },
  title: { fontFamily: fonts.title, fontSize: 16, lineHeight: 21, letterSpacing: -0.2, color: colors.text },
  clock: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, letterSpacing: -0.2, color: colors.text, fontVariant: ['tabular-nums'] },
  next: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.soft },
}));
