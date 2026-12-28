import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, useAnimatedRef, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { Cta } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { Tap } from '@/components/tap';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { formatLongDay } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { fonts, STAGGER, themed, TIME, useTheme } from '@/theme';
import { useRunning } from '@/workouts/live-store';
import { openWorkout, useMyPlans } from '@/workouts/plan-store';
import { NO_ACCOUNT, useRun } from '@/workouts/run-store';
import { placeSport, removeSport, startSports, useMySports, useSport, useSportsRead } from '@/workouts/sport';
import { alreadyDone, moved, sportLine, sportOrder, type Sport } from '@/workouts/sports';
import { sportGrid } from '@/workouts/sports-grid';
import type { Rect } from './sport-bloom';
import { SportCatalog } from './sport-catalog';
import { CARD_RADIUS } from './sport-face';
import { SportTile } from './sport-tile';

const SIDE = 16;
const MAX_WIDTH = 560;
const TOP = 14;
/** Data, pergunta e a folga até o primeiro cartão. */
const HEAD = 74;
/** Sem internet na primeira vez não dá para saber o que a pessoa pratica: aparecem os que têm fichas e a corrida. */
const UNKNOWN: Sport[] = ['gym', 'run', 'crossfit', 'home'];
/** Os que guardam um registro pela metade. O treino de musculação aberto vem da barra em cima das abas. */
const DRAFTS = ['crossfit', 'home'] as const;

/** A primeira vez: a pessoa marca o que pratica, e a página nasce com esses esportes. */
function FirstSports() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const [chosen, setChosen] = useState<Sport[]>([]);
  return (
    <View style={styles.flex}>
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={styles.first}>
        <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          O que você pratica?
        </Text>
        <SportCatalog many chosen={chosen} onPick={(s) => setChosen((all) => (all.includes(s) ? all.filter((o) => o !== s) : [...all, s]))} />
      </ScrollView>
      <View style={[styles.done, { paddingBottom: bottom }]}>
        <Cta label="Pronto" disabled={chosen.length === 0} onPress={() => startSports(chosen)} />
      </View>
    </View>
  );
}

type Hand = { sport: Sport; to: number };
type Props = { onPick: (sport: Sport, from: Rect) => void; waiting?: boolean };

/** A porta da aba Treinos: os esportes que a pessoa pratica, com o mais treinado grande, em cima. `waiting`: está por baixo da tela de um esporte, com os bonecos parados. */
export function SportPage({ onPick, waiting = false }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const bottom = useTabBarSpace(false);
  const window = useWindowDimensions();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const { run } = useRun(uid ?? NO_ACCOUNT);
  const last = useSport();
  const mine = useMySports();
  const read = useSportsRead();
  const focused = useIsFocused();
  // Montada por baixo, a página já aparece pronta para quem puxa a tela.
  const [still] = useState(waiting);
  const clock = useMoveClock(focused && !waiting);
  const [now, setNow] = useState(() => new Date());
  const [drafts, setDrafts] = useState<Sport[]>([]);
  const live = useRunning();
  const [arranging, setArranging] = useState(false);
  /** O cartão na mão e o lugar em que ele está agora. */
  const [hand, setHand] = useState<Hand | null>(null);
  /** O mesmo, na hora: ao soltar, a última mudança de lugar pode ainda não ter chegado à tela. */
  const held = useRef<Hand | null>(null);
  const hold = useCallback((next: Hand | null) => {
    held.current = next;
    setHand(next);
  }, []);
  const grid = useAnimatedRef<Animated.View>();
  const wave = useSharedValue(0);

  // A aba fica aberta de um dia para o outro: ao voltar, a data precisa ser a de hoje.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      if (uid) {
        Promise.all(DRAFTS.map(async (s) => ((await openWorkout(uid, s)) ? s : null))).then((found) => alive && setDrafts(found.filter((s) => s !== null)));
      }
      return () => {
        alive = false;
        setArranging(false);
        hold(null);
      };
    }, [hold, uid]),
  );
  useEffect(() => {
    if (!arranging) return;
    if (!reduce) {
      wave.set(-1);
      wave.set(withRepeat(withTiming(1, { duration: 150, easing: Easing.inOut(Easing.quad) }), -1, true));
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setArranging(false);
      return true;
    });
    return () => {
      wave.set(0);
      back.remove();
    };
  }, [arranging, reduce, wave]);

  const done = activities.status === 'ready' ? activities.value : [];
  const saved = plans.status === 'ready' ? plans.value : [];
  // Sem as fichas ou os treinos na mão, convidar a montar a primeira ficha seria mentira.
  const known = (activities.status === 'ready' && plans.status === 'ready') || !isFirebaseConfigured;
  const failed = activities.status === 'error' || plans.status === 'error' || read === 'failed';
  const before = mine ? [] : alreadyDone(done, saved, last);
  const settled = known && read === 'done';
  // Quem já usava o app não responde nada: a página dele nasce do que ele já fez.
  const adopt = settled && !demo ? before.join() : '';
  useEffect(() => {
    if (adopt) startSports(adopt.split(',') as Sport[]);
  }, [adopt]);

  if (settled && !mine && before.length === 0) return <FirstSports />;

  const list = mine?.list ?? (before.length > 0 ? before : failed ? UNKNOWN : []);
  const order = sportOrder({ list, fixed: mine?.fixed ?? false }, done, now, last);
  const shown = hand ? moved(order, hand.sport, hand.to) : order;
  const lineOf = (s: Sport) => {
    const going = run?.session.endedAt === null && run.session.kind === s ? true : s === 'gym' ? live !== null : drafts.includes(s);
    return known || going ? sportLine(s, saved, done, now, going) : '';
  };

  const width = Math.min(window.width, MAX_WIDTH) - SIDE * 2;
  const { slots, more, height } = sportGrid(shown.length, width, window.height - insets.top - TOP - HEAD - bottom, arranging);
  const grab = (s: Sport) => {
    haptic.select();
    setArranging(true);
    hold({ sport: s, to: order.indexOf(s) });
  };
  const release = (s: Sport, ok: boolean) => {
    const to = held.current?.to ?? null;
    // Interrompido pelo celular, nada muda de lugar.
    if (ok && to !== null && to !== order.indexOf(s)) placeSport(order, s, to);
    hold(null);
  };
  return (
    <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.page, { paddingBottom: bottom }]} scrollEnabled={!hand}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text style={styles.date} maxFontSizeMultiplier={1.2}>
            {formatLongDay(now)}
          </Text>
          <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
            {arranging ? 'Meus esportes' : 'Qual é o treino?'}
          </Text>
        </View>
        {arranging && (
          <Tap style={styles.ready} onPress={() => setArranging(false)}>
            <Text style={styles.readyText}>Pronto</Text>
          </Tap>
        )}
      </View>
      {list.length > 0 && (
        <Animated.View ref={grid} style={{ height }} collapsable={false}>
          {order.map((s) => (
            <SportTile
              key={s} sport={s} index={shown.indexOf(s)} slots={slots} line={lineOf(s)} clock={clock} grid={grid} arranging={arranging} held={hand?.sport === s}
              canRemove={list.length > 1} wave={wave} still={still} onPick={(from) => onPick(s, from)} onArrange={() => setArranging(true)}
              onGrab={() => grab(s)}
              onMove={(to) => {
                haptic.select();
                hold({ sport: s, to });
              }}
              onRelease={(ok) => release(s, ok)}
              onRemove={() => {
                haptic.success();
                removeSport(s);
              }}
            />
          ))}
          {more && (
            <Animated.View
              style={[styles.more, { left: more.x, top: more.y, width: more.width, height: more.height }]} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}
              entering={reduce || still ? undefined : FadeInDown.duration(260).delay(shown.length * STAGGER)}>
              <Tap style={[styles.other, more.width === width ? styles.otherRow : styles.otherHalf, { height: more.height }]} onPress={() => router.push('/outro-esporte')}>
                <View style={styles.plus}>
                  <MaterialCommunityIcons name="plus" size={28} color={colors.background} />
                </View>
                <Text style={styles.otherText} maxFontSizeMultiplier={1.15}>
                  Outro esporte
                </Text>
              </Tap>
            </Animated.View>
          )}
        </Animated.View>
      )}
      <ClearEdge />
    </ScrollView>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  page: { paddingTop: TOP, paddingHorizontal: SIDE, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  head: { height: HEAD, flexDirection: 'row', alignItems: 'flex-start' },
  date: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, marginBottom: 2, color: colors.textSecondary },
  question: { fontFamily: fonts.title, fontSize: 31, lineHeight: 38, letterSpacing: -0.3, color: colors.text },
  ready: { height: 40, marginTop: 18, paddingHorizontal: 20, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  readyText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.background },
  more: { position: 'absolute' },
  other: { borderRadius: CARD_RADIUS, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: colors.card },
  otherHalf: { padding: 14, gap: 12 },
  otherRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 14 },
  plus: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
  otherText: { fontFamily: fonts.title, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: colors.text },
  first: { paddingTop: 22, paddingHorizontal: SIDE, paddingBottom: 24, gap: 24, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  done: { paddingHorizontal: SIDE, paddingTop: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
}));
