import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, mix, MIN_TOUCH, STAGGER } from '@/theme';
import { bodyPaint } from '@/workouts/body-paint';
import { findExercise, sameName } from '@/workouts/catalog';
import { kg as kgText } from '@/workouts/describe';
import { bestLoads, parseNumber } from '@/workouts/form';
import {
  addRow, allSets, changeRest, clockText, doneSets, elapsedMs, endRest, goTo, lastTime, liveVolume, madeSets, MAX_KG, MAX_REPS, moveItem, nextIndex, pause, pauseRest,
  resumeRest, sessionActivity, setRow, toggleRow, type LiveSession,
} from '@/workouts/live';
import { openExercise } from '@/workouts/open-exercise';
import { BodyMap, type BodyColors } from '../body-map';
import { ExerciseCard, ROW, rowTop, type Editing, type Field } from './exercise-card';
import { Keypad } from './keypad';
import { Reorder, type Held } from './reorder';
import { RestBar } from './rest-bar';

/** Duração do treino. Tocar pausa. */
function Clock({ session, onPause }: { session: LiveSession; onPause: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const text = clockText(elapsedMs(session, now));
  return (
    <Pressable style={styles.stat} onPress={onPause} accessibilityRole="button" accessibilityLabel={`Tempo de treino: ${text}. Pausar`}>
      <View style={styles.label}>
        <Text style={styles.statLabel}>Duração</Text>
        <MaterialCommunityIcons name="pause-circle" size={16} color={colors.text} />
      </View>
      <Text style={[styles.statValue, styles.clock]} maxFontSizeMultiplier={1.1}>
        {text}
      </Text>
    </Pressable>
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue} numberOfLines={1} maxFontSizeMultiplier={1.1}>
      {value}
    </Text>
  </View>
);

/** Os músculos ganham cor conforme as séries são marcadas. */
function Body({ session, history, color }: { session: LiveSession; history: Activity[]; color: string }) {
  const colored: BodyColors = {};
  if (doneSets(session) > 0) {
    const activity = { id: session.id, ...sessionActivity(session, history) };
    const paint = bodyPaint([activity], activity.startAt);
    const strongest = Math.max(0.01, ...[...paint.values()].map((p) => p.level));
    for (const [m, p] of paint) colored[m] = { color, level: 0.4 + (p.level / strongest) * 0.6 };
  }
  return (
    <View style={styles.body} aria-hidden>
      <BodyMap side="front" height={54} colored={colored} />
      <BodyMap side="back" height={54} colored={colored} />
    </View>
  );
}

type Props = {
  session: LiveSession;
  history: Activity[];
  color: string;
  clock: SharedValue<number>;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  /** Seta do alto: pergunta se é para pausar, terminar ou cancelar. */
  onStop: () => void;
  onFinish: () => void;
  onMenu: (item: number) => void;
  onRest: () => void;
  onAdd: () => void;
};

const GAP = 12;

/** O treino em tabela: todos os exercícios em uma lista, com a última vez ao lado do que será feito hoje. */
export function SetTable({ session, history, color, clock, apply, onStop, onFinish, onMenu, onRest, onAdd }: Props) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [now] = useState(() => new Date());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  /** A altura de cada cartão, até onde a lista já rolou e quanto dela aparece. */
  const heights = useRef(new Map<string, number>());
  const scrolled = useRef(0);
  const [seen, setSeen] = useState(0);
  const [held, setHeld] = useState<Held | null>(null);
  const drag = useSharedValue(0);

  const { items } = session;
  /** O mesmo exercício pode entrar duas vezes, e a ordem pode mudar. */
  const keys = items.map((item, i) => `${items.slice(0, i).filter((x) => x.name === item.name).length}-${item.name}`);
  const topOf = (i: number) => keys.slice(0, i).reduce((y, k) => y + (heights.current.get(k) ?? 0) + GAP, 0);
  const show = (i: number) => scroll.current?.scrollTo({ y: Math.max(0, topOf(i) - 8), animated: !reduce });
  const current = nextIndex(session);
  const turn = current === null ? null : keys[current];
  const best = bestLoads(history);
  const row = editing ? items[editing.item]?.sets[editing.row] : undefined;

  /** Rola só o necessário para a linha do teclado ficar à vista. */
  const reveal = useEffectEvent(() => {
    if (!editing) return;
    const top = topOf(editing.item) + rowTop(editing.row);
    const y = scrolled.current;
    const to = top + ROW + 12 > y + seen ? top + ROW + 12 - seen : top - 12 < y ? top - 12 : y;
    if (to !== y) scroll.current?.scrollTo({ y: Math.max(0, to), animated: !reduce });
  });
  useEffect(() => {
    reveal();
  }, [editing?.item, editing?.row, seen]);

  // Terminado um exercício, o próximo vem para o alto da tela, depois de dar tempo de ver a última série acender.
  const before = useRef(turn);
  const follow = useEffectEvent(() => {
    before.current = turn;
    if (current !== null && !editing && !held) show(current);
  });
  useEffect(() => {
    if (turn === before.current) return;
    const timer = setTimeout(follow, 900);
    return () => clearTimeout(timer);
  }, [turn]);

  // Depois que os cartões se arrumam, fica à vista o que acabou de entrar ou de mudar de lugar. Se a vez mudou junto, é ela que aparece.
  const [moved, setMoved] = useState<{ item: number } | null>(null);
  const size = useRef(items.length);
  const bring = useEffectEvent(() => {
    const more = items.length - size.current;
    size.current = items.length;
    if (more > 0) show(items.length - 1);
    else if (more === 0 && moved) show(current !== null && turn !== before.current ? current : moved.item);
  });
  useEffect(() => {
    const timer = setTimeout(bring, 220);
    return () => clearTimeout(timer);
  }, [moved, items.length]);

  const typing = editing !== null;
  const close = useCallback(() => setEditing(null), []);
  // Com o teclado aberto, o voltar do celular só fecha ele.
  useEffect(() => {
    if (!typing) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => handler.remove();
  }, [close, typing]);

  const field = (item: number, at: number, name: Field) =>
    setEditing(editing?.item === item && editing.row === at && editing.field === name ? null : { item, row: at, field: name, typed: null });

  const type = (typed: string) => {
    if (!editing) return;
    const kg = editing.field === 'kg';
    const text = typed.replace(/^0+(?=\d)/, '').replace(/^,/, '0,');
    if (!/^\d*(,\d{0,2})?$/.test(text)) return;
    const value = parseNumber(text.replace(/,$/, ''), kg ? MAX_KG : MAX_REPS, kg ? 2 : 0);
    // Passou do limite: a tecla não entra. Campo vazio, ou zero repetições, ainda não vale como número.
    if (text !== '' && value === null) return;
    setEditing({ ...editing, typed: text });
    if (value !== null && (kg || value > 0)) apply((s) => setRow(s, editing.item, editing.row, { [editing.field]: value }));
  };
  const step = (by: number) => {
    if (!editing) return;
    setEditing({ ...editing, typed: null });
    apply((s) => setRow(s, editing.item, editing.row, { [editing.field]: s.items[editing.item].sets[editing.row][editing.field] + by }));
  };

  const grab = (item: number, y: number) => {
    if (items.length < 2) return;
    haptic.tap();
    close();
    setHeld({ item, y: topOf(item) - scrolled.current + y, released: null });
  };
  const release = (done: boolean) => setHeld((h) => h && { ...h, released: done ? 'done' : 'canceled' });
  const place = (to: number) => {
    if (!held) return;
    setHeld(null);
    if (to === held.item) return;
    apply((s) => moveItem(s, held.item, to, Date.now()));
    setMoved({ item: to });
  };

  const check = (item: number, at: number) => {
    if (items[item].sets[at].done) haptic.tap();
    else haptic.success();
    close();
    apply((s) => toggleRow(s, item, at, Date.now()));
  };
  const next = () => {
    if (!editing || !row) return;
    if (editing.field === 'kg') setEditing({ ...editing, field: 'reps', typed: null });
    else if (row.done) close();
    else check(editing.item, editing.row);
  };

  const finished = current === null && doneSets(session) > 0;
  return (
    <View style={styles.screen}>
      <Light color={color} />
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={styles.bar}>
          <Tap style={styles.round} onPress={onStop} accessibilityLabel="Parar o treino">
            <MaterialCommunityIcons name="chevron-down" size={27} color={colors.text} />
          </Tap>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
            {session.title || 'Treino'}
          </Text>
          <Tap style={[styles.finish, { backgroundColor: color }]} onPress={onFinish}>
            <Text style={styles.finishText} maxFontSizeMultiplier={1.1}>
              Concluir
            </Text>
          </Tap>
        </View>
        <View style={styles.stats}>
          <Clock session={session} onPause={() => apply((s) => pause(s, Date.now()))} />
          <Stat label="Carga" value={kgText(Math.round(liveVolume(session)))} />
          <Stat label="Séries" value={`${doneSets(session)} de ${allSets(session)}`} />
          {width >= 360 && <Body session={session} history={history} color={color} />}
        </View>
      </View>

      <View style={styles.screen}>
        <ScrollView
          ref={scroll}
          style={styles.screen}
          contentContainerStyle={styles.content}
          scrollEnabled={held === null}
          scrollEventThrottle={32}
          onScroll={(e) => {
            scrolled.current = e.nativeEvent.contentOffset.y;
          }}
          onLayout={(e) => setSeen(e.nativeEvent.layout.height)}>
          {items.map((item, i) => {
            const old = best.get(sameName(item.name));
            return (
              <Animated.View
                key={keys[i]}
                entering={reduce ? undefined : FadeInDown.duration(280).delay(Math.min(i, 5) * STAGGER)}
                layout={reduce ? undefined : LinearTransition.duration(200)}
                onLayout={(e) => {
                  heights.current.set(keys[i], e.nativeEvent.layout.height);
                }}>
                <ExerciseCard
                  item={item}
                  last={lastTime(history, item.name)}
                  now={now}
                  restS={session.restS}
                  current={i === current}
                  record={old !== undefined && madeSets(item).some((r) => r.kg > old)}
                  editing={editing?.item === i ? editing : null}
                  color={color}
                  clock={clock}
                  drag={drag}
                  onGrab={(y) => grab(i, y)}
                  onRelease={release}
                  onField={(at, name) => field(i, at, name)}
                  onCheck={(at) => check(i, at)}
                  onAdd={() => apply((s) => addRow(s, i))}
                  onRest={onRest}
                  onMenu={() => {
                    close();
                    onMenu(i);
                  }}
                  onOpen={() => openExercise(item.name)}
                  onReturn={() => apply((s) => goTo(s, i))}
                />
              </Animated.View>
            );
          })}
          <Tap
            style={[styles.more, { borderColor: mix(color, colors.background, 0.5) }]}
            onPress={() => {
              close();
              onAdd();
            }}>
            <MaterialCommunityIcons name="plus" size={20} color={colors.text} />
            <Text style={styles.moreText}>Adicionar exercício</Text>
          </Tap>
          {items.length > 1 && <Text style={styles.hint}>Para mudar a ordem, segure o nome do exercício e arraste.</Text>}
        </ScrollView>
        {held && <Reorder items={items} held={held} drag={drag} color={color} clock={clock} onDone={place} />}
      </View>

      {(session.rest || (finished && !typing)) && (
        <View style={[styles.footer, { paddingBottom: typing ? 6 : insets.bottom + 12 }]}>
          {session.rest ? (
            <RestBar
              rest={session.rest}
              color={color}
              slim={typing}
              onChange={(seconds) => apply((s) => changeRest(s, seconds, Date.now()))}
              onPause={() => apply((s) => pauseRest(s, Date.now()))}
              onResume={() => apply((s) => resumeRest(s, Date.now()))}
              onEnd={() => apply(endRest)}
            />
          ) : (
            <Cta label="Concluir treino" icon="check-bold" onPress={onFinish} color={color} />
          )}
        </View>
      )}
      {editing && row && (
        <Keypad
          field={editing.field}
          title={`Série ${editing.row + 1} de ${items[editing.item].name}`}
          kg={row.kg}
          step={items[editing.item].step}
          equipment={findExercise(items[editing.item].name)?.equipment}
          roomy={height >= 760}
          color={color}
          bottom={insets.bottom}
          next={editing.field === 'kg' ? 'Ir para reps' : row.done ? 'Pronto' : 'Marcar série'}
          onKey={(k) => type((editing.typed ?? '') + k)}
          onErase={() => type((editing.typed ?? '').slice(0, -1))}
          onStep={step}
          onNext={next}
          onClose={close}
        />
      )}
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { ...column, paddingHorizontal: 12, gap: 6, paddingBottom: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, backgroundColor: '#ffffff14', alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 20, letterSpacing: -0.3, color: colors.text },
  finish: { height: MIN_TOUCH, borderRadius: 22, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center' },
  finishText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 6, minHeight: 56 },
  stat: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: '#c4bdd6' },
  statValue: { fontFamily: fonts.title, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: colors.text },
  clock: { fontVariant: ['tabular-nums'] },
  body: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 5 },
  content: { ...column, paddingHorizontal: 12, paddingBottom: 16, gap: GAP },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 25, borderWidth: 1, borderStyle: 'dashed' },
  moreText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary, textAlign: 'center' },
  footer: { ...column, paddingHorizontal: 12, paddingTop: 8 },
});
