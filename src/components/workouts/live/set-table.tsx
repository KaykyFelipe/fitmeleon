import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, LinearTransition, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import type { Spot } from '@/components/hold/drop';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { Light } from '@/components/training/light';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, mix, STAGGER, themed, useTheme } from '@/theme';
import { bodyPaint } from '@/workouts/body-paint';
import { findExercise, sameName } from '@/workouts/catalog';
import { CARDIO_METERS, lastCardio, minutesText } from '@/workouts/cardio';
import { blockAt, blocksOf } from '@/workouts/combos';
import { kg as kgText } from '@/workouts/describe';
import { bestLoads, parseNumber } from '@/workouts/form';
import {
  addDrop, addRound, canPair, changeRest, clockText, cutAt, doneSets, dropSpots, elapsedMs, endRest, goTo, joinBlocks, lastTime, liveCardioMs, liveSeries, liveVolume, madeSets, MAX_KG, MAX_REPS,
  moveBlock, nudgeCardio, pause, pauseCardio, pauseRest, removeCut, restoreCut, resumeRest, rowName, rowsInOrder, sessionActivity, setCardioMeters, setRow, skipGo, startCardio, toggleRow, turn as turnOf, type LiveSession, type Place,
} from '@/workouts/live';
import { openExercise } from '@/workouts/open-exercise';
import { BodyMap, type BodyColors } from '../body-map';
import { CardioCard } from './cardio-card';
import { ExerciseCard, lineTop, ROW, type Editing, type Field } from './exercise-card';
import { GoBar } from './go-bar';
import { Keypad } from './keypad';
import { progress, Reorder, type Held } from './reorder';
import { RestBar } from './rest-bar';

/** Duração do treino. Tocar pausa. */
function Clock({ session, onPause }: { session: LiveSession; onPause: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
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

const Stat = ({ label, value }: { label: string; value: string }) => {
  const styles = useStyles();
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {value}
      </Text>
    </View>
  );
};

/** Em um treino só de cardio, o tempo dele no lugar da carga e das séries. */
function CardioStat({ session }: { session: LiveSession }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const ms = liveCardioMs(session, now);
  return <Stat label="Cardio" value={ms > 0 ? minutesText(ms / 1000) : '0 min'} />;
}

/** Os músculos ganham cor conforme as séries são marcadas. */
function Body({ session, history, color }: { session: LiveSession; history: Activity[]; color: string }) {
  const styles = useStyles();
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
  apply: (change: (s: LiveSession) => LiveSession) => void;
  /** Seta do alto, ou puxar o alto da tela para baixo: o treino continua na barra em cima das abas. */
  onMinimize: () => void;
  onCancel: () => void;
  onFinish: () => void;
  onMenu: (item: number, spot: Spot) => void;
  /** Dá para fazer drop-set em mais de uma série: pergunta qual. */
  onDrop: (item: number) => void;
  onRest: () => void;
  /** Escolher o tempo de um cardio na roda. */
  onMinutes: (item: number) => void;
  onAdd: () => void;
};

const GAP = 12;
/** Quanto puxar o alto da tela, ou com que pressa, para minimizar. */
const PULL = 70;
const FLICK = 800;

/** O treino em tabela: todos os exercícios em uma lista, com a última vez ao lado do que será feito hoje. */
export function SetTable({ session, history, color, apply, onMinimize, onCancel, onFinish, onMenu, onDrop, onRest, onMinutes, onAdd }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [now] = useState(() => new Date());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  /** A altura de cada cartão, até onde a lista já rolou e quanto dela aparece. */
  const heights = useRef(new Map<string, number>());
  /** Onde começa a tabela dentro de cada cartão. */
  const tables = useRef(new Map<string, number>());
  const scrolled = useRef(0);
  const [seen, setSeen] = useState(0);
  const [held, setHeld] = useState<Held | null>(null);
  const drag = useSharedValue(0);
  /** A série afastada, com o botão de excluir à mostra. Uma de cada vez. */
  const [swiped, setSwiped] = useState<Place | null>(null);
  /** Uma série está saindo: os cartões acompanham a altura dela, sem a mola de quando mudam de lugar. */
  const [leaving, setLeaving] = useState(false);

  const { items, go } = session;
  /** Cada cartão é um bloco: um exercício ou um bi-set. */
  const blocks = blocksOf(items);
  /** O mesmo exercício pode entrar duas vezes, e a ordem pode mudar. */
  const keys = blocks.map(([i]) => `${items.slice(0, i).filter((x) => x.name === items[i].name).length}-${items[i].name}`);
  const topOf = (b: number) => keys.slice(0, b).reduce((y, k) => y + (heights.current.get(k) ?? 0) + GAP, 0);
  const show = (b: number) => scroll.current?.scrollTo({ y: Math.max(0, topOf(b) - 8), animated: !reduce });
  const spot = turnOf(session);
  const current = spot === null ? null : blockAt(items, spot.item);
  const turn = current === null ? null : keys[current];
  const best = bestLoads(history);
  const row = editing ? items[editing.item]?.sets[editing.row] : undefined;

  /** Rola só o necessário para a linha ficar à vista. */
  const reveal = ({ item, row: at }: Place) => {
    const b = blockAt(items, item);
    const lines = rowsInOrder(session, item);
    const k = lines.findIndex((l) => l.item === item && l.row === at);
    if (k < 0) return;
    const top = topOf(b) + (tables.current.get(keys[b]) ?? 0) + lineTop(lines, k, blocks[b].length > 1);
    const y = scrolled.current;
    const to = top + ROW + 12 > y + seen ? top + ROW + 12 - seen : top - 12 < y ? top - 12 : y;
    if (to !== y) scroll.current?.scrollTo({ y: Math.max(0, to), animated: !reduce });
  };
  const revealField = useEffectEvent(() => {
    if (editing) reveal(editing);
  });
  useEffect(() => {
    revealField();
  }, [editing?.item, editing?.row, seen]);

  // Terminado um cartão, o próximo vem para o alto da tela, depois de dar tempo de ver a última série acender.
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

  // Dentro do bi-set, e no drop-set, a próxima linha não pode ficar escondida. O que é para já aparece logo.
  const followRow = useEffectEvent(() => {
    if (spot && turn === before.current && !editing && !held && (go || blocks[current ?? 0].length > 1)) reveal(spot);
  });
  useEffect(() => {
    const timer = setTimeout(followRow, 320);
    return () => clearTimeout(timer);
  }, [spot?.item, spot?.row, seen]);

  // Depois que os cartões se arrumam, fica à vista o que acabou de entrar ou de mudar de lugar. Se a vez mudou junto, é ela que aparece.
  const [moved, setMoved] = useState<{ block: number } | null>(null);
  const size = useRef(items.length);
  const tail = keys[keys.length - 1];
  const end = useRef(tail);
  const bring = useEffectEvent(() => {
    const more = items.length - size.current;
    const last = end.current;
    size.current = items.length;
    end.current = tail;
    // Substituído ou devolvido no meio da lista, ele já está à vista.
    if (more > 0) {
      if (tail !== last) show(blocks.length - 1);
    } else if (more === 0 && moved) show(current !== null && turn !== before.current ? current : moved.block);
  });
  useEffect(() => {
    const timer = setTimeout(bring, 220);
    return () => clearTimeout(timer);
  }, [moved, items.length]);

  const typing = editing !== null;
  const close = useCallback(() => {
    setEditing(null);
    setSwiped(null);
  }, []);
  // Com o teclado aberto, o voltar do celular só fecha ele.
  useEffect(() => {
    if (!typing) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => handler.remove();
  }, [close, typing]);

  const field = ({ item, row: at }: Place, name: Field) => {
    setSwiped(null);
    setEditing(editing?.item === item && editing.row === at && editing.field === name ? null : { item, row: at, field: name, typed: null });
  };

  const type = (typed: string) => {
    if (!editing) return;
    const kg = editing.field === 'kg';
    const km = editing.field === 'km';
    const text = typed.replace(/^0+(?=\d)/, '').replace(/^,/, '0,');
    if (!/^\d*(,\d{0,2})?$/.test(text)) return;
    const value = parseNumber(text.replace(/,$/, ''), km ? CARDIO_METERS.max / 1000 : kg ? MAX_KG : MAX_REPS, kg || km ? 2 : 0);
    // Passou do limite: a tecla não entra. Campo vazio, ou zero repetições, ainda não vale como número.
    if (text !== '' && value === null) return;
    setEditing({ ...editing, typed: text });
    if (km) return apply((s) => setCardioMeters(s, editing.item, (value ?? 0) * 1000));
    if (value !== null && (kg || value > 0)) apply((s) => setRow(s, editing.item, editing.row, { [editing.field]: value }));
  };
  const step = (by: number) => {
    if (!editing) return;
    setEditing({ ...editing, typed: null });
    const { field: name } = editing;
    if (name === 'km') return apply((s) => setCardioMeters(s, editing.item, Math.max(0, (s.items[editing.item].cardio?.meters ?? 0) + by * 1000)));
    apply((s) => setRow(s, editing.item, editing.row, { [name]: s.items[editing.item].sets[editing.row][name] + by }));
  };

  const grab = (block: number, y: number) => {
    if (blocks.length < 2) return;
    haptic.tap();
    close();
    setHeld({ item: block, y: topOf(block) - scrolled.current + y, released: null });
  };
  const release = (done: boolean) => setHeld((h) => h && { ...h, released: done ? 'done' : 'canceled' });
  const place = (to: number, onto: number | null) => {
    if (!held) return;
    const from = held.item;
    setHeld(null);
    if (onto !== null) {
      haptic.success();
      apply((s) => joinBlocks(s, from, onto, Date.now()));
      setMoved({ block: onto > from ? onto - 1 : onto });
    } else if (to !== from) {
      apply((s) => moveBlock(s, from, to, Date.now()));
      setMoved({ block: to });
    }
  };

  const check = ({ item, row: at }: Place) => {
    if (items[item].sets[at].done) haptic.tap();
    else haptic.success();
    close();
    apply((s) => toggleRow(s, item, at, Date.now()));
  };
  const erase = (place: Place) => {
    close();
    setLeaving(false);
    const cut = cutAt(session, place);
    if (!cut) return;
    const { name } = items[place.item];
    apply((s) => removeCut(s, cut, Date.now()));
    const said = cut.rows[0].drop ? 'excluído' : 'excluída';
    notify(cut.gone ? `${name} saiu do treino` : `${rowName(items[place.item], place.row)} ${said}`, {
      color, action: { label: 'Desfazer', onPress: () => apply((s) => restoreCut(s, cut)) },
    });
  };
  const drop = (item: number) => {
    close();
    const spots = dropSpots(session, item);
    if (spots.length > 1) return onDrop(item);
    haptic.tap();
    apply((s) => addDrop(s, spots[0].item, spots[0].series, Date.now()));
  };
  const next = () => {
    if (!editing || !row) return;
    if (editing.field === 'km') close();
    else if (editing.field === 'kg') setEditing({ ...editing, field: 'reps', typed: null });
    else if (row.done) close();
    else check(editing);
  };

  const series = liveSeries(session);
  const finished = current === null && doneSets(session) > 0;
  const pull = Gesture.Pan()
    .activeOffsetY([-1000, 14])
    .failOffsetX([-24, 24])
    .onEnd((e) => {
      if (e.translationY > PULL || e.velocityY > FLICK) scheduleOnRN(onMinimize);
    });
  return (
    <View style={styles.screen}>
      <Light color={color} />
      <GestureDetector gesture={pull}>
        <View style={[styles.top, { paddingTop: insets.top + 8 }]} collapsable={false}>
          <View style={styles.bar}>
            <Tap style={styles.round} onPress={onMinimize} accessibilityLabel="Minimizar o treino">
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
            {series.all > 0 ? (
              <>
                <Stat label="Carga" value={kgText(Math.round(liveVolume(session)))} />
                <Stat label="Séries" value={`${series.done} de ${series.all}`} />
              </>
            ) : (
              <CardioStat session={session} />
            )}
            {width >= 360 && <Body session={session} history={history} color={color} />}
          </View>
        </View>
      </GestureDetector>

      <View style={styles.screen}>
        <ScrollView
          ref={scroll}
          style={styles.screen}
          contentContainerStyle={styles.content}
          scrollEnabled={held === null}
          scrollEventThrottle={32}
          onScrollBeginDrag={() => setSwiped(null)}
          onScroll={(e) => {
            scrolled.current = e.nativeEvent.contentOffset.y;
          }}
          onLayout={(e) => setSeen(e.nativeEvent.layout.height)}>
          {blocks.map((block, b) => {
            const [at] = block;
            const item = items[at];
            return (
              <Animated.View
                key={keys[b]}
                entering={reduce ? undefined : FadeInDown.duration(280).delay(Math.min(b, 5) * STAGGER)}
                layout={reduce || leaving ? undefined : LinearTransition.duration(200)}
                onLayout={(e) => {
                  heights.current.set(keys[b], e.nativeEvent.layout.height);
                }}>
                {item.cardio ? (
                  <CardioCard
                    item={item} timer={item.cardio} at={at} last={lastCardio(history, item.name)} now={now} turn={b === current} editing={editing} color={color} drag={drag}
                    onGrab={(y) => grab(b, y + 12)}
                    onRelease={release}
                    onStart={() => {
                      haptic.success();
                      close();
                      apply((s) => startCardio(s, at, Date.now()));
                    }}
                    onPause={() => {
                      haptic.tap();
                      apply((s) => pauseCardio(s, at, Date.now()));
                    }}
                    onNudge={(minutes) => {
                      haptic.select();
                      apply((s) => nudgeCardio(s, at, minutes, Date.now()));
                    }}
                    onGoal={() => {
                      close();
                      onMinutes(at);
                    }}
                    onCheck={() => check({ item: at, row: 0 })}
                    onDistance={() => field({ item: at, row: 0 }, 'km')}
                    onDistanceAt={(y) => {
                      tables.current.set(keys[b], y);
                    }}
                    onMenu={(spot) => {
                      close();
                      onMenu(at, spot);
                    }}
                    onOpen={() => openExercise(item.name)}
                    onReturn={() => apply((s) => goTo(s, at))}
                  />
                ) : (
                  <ExerciseCard
                    members={block.map((i) => {
                      const item = items[i];
                      const old = best.get(sameName(item.name));
                      return { item, at: i, last: lastTime(history, item.name), record: old !== undefined && madeSets(item).some((r) => r.kg > old) };
                    })}
                    lines={rowsInOrder(session, block[0])}
                    now={now}
                    restS={session.restS}
                    turn={b === current ? spot : null}
                    editing={editing}
                    color={color}
                    drag={drag}
                    onGrab={(y) => grab(b, y)}
                    onRelease={release}
                    onTable={(y) => {
                      tables.current.set(keys[b], y);
                    }}
                    onField={field}
                    onCheck={check}
                    onAdd={() => apply((s) => addRound(s, block[0]))}
                    onDrop={dropSpots(session, block[0]).length > 0 ? () => drop(block[0]) : null}
                    onRest={onRest}
                    onMenu={(i, spot) => {
                      close();
                      onMenu(i, spot);
                    }}
                    onOpen={openExercise}
                    onReturn={(i) => apply((s) => goTo(s, i))}
                    swiped={swiped}
                    onSwiped={(place) => {
                      setEditing(null);
                      setSwiped(place);
                    }}
                    onLeaving={() => setLeaving(true)}
                    onErase={erase}
                  />
                )}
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
          <TextButton label="Cancelar treino" onPress={onCancel} />
        </ScrollView>
        {held && (
          <Reorder
            blocks={blocks.map((b) => b.map((i) => items[i]))} note={progress} held={held} joinable={blocks.map((_, b) => canPair(session, held.item, b))} drag={drag} color={color}
            onDone={place}
          />
        )}
      </View>

      {(session.rest || go || (finished && !typing)) && (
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
          ) : go ? (
            <GoBar
              key={`${go.item}-${go.row}`} go={go} items={items} color={color} slim={typing} onShow={() => reveal(go)}
              onSkip={() => apply((s) => skipGo(s, Date.now()))}
            />
          ) : (
            <Cta label="Concluir treino" icon="check-bold" onPress={onFinish} color={color} />
          )}
        </View>
      )}
      {editing && row && (
        <Keypad
          field={editing.field}
          title={editing.field === 'km' ? `${items[editing.item].name}: distância em km` : `${rowName(items[editing.item], editing.row)} de ${items[editing.item].name}`}
          kg={row.kg}
          step={editing.field === 'km' ? 0.1 : items[editing.item].step}
          equipment={findExercise(items[editing.item].name)?.equipment}
          roomy={height >= 760}
          color={color}
          bottom={insets.bottom}
          next={editing.field === 'kg' ? 'Ir para reps' : editing.field === 'km' || row.done ? 'Pronto' : 'Marcar série'}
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

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1 },
  top: { ...column, paddingHorizontal: 12, gap: 6, paddingBottom: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 20, letterSpacing: -0.3, color: colors.text },
  finish: { height: MIN_TOUCH, borderRadius: 22, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center' },
  finishText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 6, minHeight: 56 },
  stat: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.lilac },
  statValue: { fontFamily: fonts.title, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: colors.text },
  clock: { fontVariant: ['tabular-nums'] },
  body: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 5 },
  content: { ...column, paddingHorizontal: 12, paddingBottom: 16, gap: GAP },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 25, borderWidth: 1, borderStyle: 'dashed' },
  moreText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  footer: { ...column, paddingHorizontal: 12, paddingTop: 8 },
}));
