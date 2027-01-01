import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { artOf, FoodArt } from '@/components/diet/art';
import { BACK, EAR, EAR_WIDTH, FACE, INK, MealFolder, MealMark } from '@/components/diet/folder';
import { landing } from '@/components/diet/landing';
import { metaOf, TALL as FRONT } from '@/components/diet/stack';
import { useLeon } from '@/components/leon/stage';
import { placeOf } from '@/components/pile';
import { FEET, LICK, TALL, type Cue, type Place } from '@/leon/engine';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { EMPTY_DAY, nextMeal, sortMeals, type Meal, type MealKind } from '@/nutrition/diet';
import { foodOf, type Item } from '@/nutrition/foods';
import type { Refusal } from '@/nutrition/talk';
import { fonts, themed, TIME } from '@/theme';

/** Uma comida da caçada: a foto e a cor que o Leon pega dela. */
export type Prey = { art: string; tint: string | null };
const TINT: Record<string, string> = { carbo: '#f2ece0', pao: '#ffc46b', feijao: '#e0783c', proteina: '#ffa24a', laticinio: '#ffe27a', fruta: '#ff5a5a', legume: '#3ecb74', gordura: '#cfe05a', castanha: '#e8a15c', doce: '#c9764a' };
export const preyOf = (food: string, item?: Item): Prey => {
  const f = foodOf(food);
  return { art: item ? artOf(item) : (f?.art ?? 'prato'), tint: TINT[f?.group ?? ''] ?? null };
};

type Folder = { id: string; name: string; kind: MealKind };
type Props = {
  color: string;
  /** Uma pasta para cada refeição que vai ficar pronta. */
  folders: Folder[];
  /** O que já ficou pronto em cada pasta, na mesma ordem. `null`: a IA ainda não chegou nela. */
  ready: (Prey[] | null)[];
  /** A resposta inteira chegou: o que falta fecha depressa. */
  over: boolean;
  /** O que passa enquanto a pasta não fica pronta. */
  passing: Prey[][];
  /** O que ela não come: passa em uma refeição que levaria aquilo, e ele recusa. */
  refused?: Refusal[];
  /** As frases do começo e de uma pasta fechada. */
  opening?: string;
  closing?: (folder: Folder) => string;
  /** No fim, as pastas pulam para a pilha da aba Dieta. */
  pile?: Meal[] | null;
  /** Espaço ocupado embaixo, como o de um botão. */
  floor?: number;
  onEnd: () => void;
};

/** Velocidade da comida que passa, em pontos por segundo. */
const DRIFT = 62;
const SIZE = 82;
/** Da língua sair até a comida estar na boca. */
const CAUGHT = (LICK.out + LICK.hold) * 1000;
const PULL = LICK.back * 1000;
const TOSS = 340;
const LANDED = CAUGHT + PULL + TOSS;
/** De uma comida à outra: esperando a IA, e quando já se sabe o que é. */
const [CALM, QUICK] = [1050, 620];
/** Quantas comidas ele pega em cada pasta antes de ir para a próxima: esperando, com ela pronta, e quando só falta mostrar muitas. */
const [CATCHES, READY, HURRY] = [3, 2, 1];
/** A pasta fecha, encolhe para a fila, e a próxima sobe. */
const SHUT = 300;
const QUEUE = 560;
const FLIGHT = 620;
/** Os lugares da comida dentro da pasta aberta, na ordem em que enchem. */
const POCKET = [2, 1, 3, 0];
const TILT = [-9, 7, -5, 10];

type Point = { x: number; y: number };
type Flyer = Prey & { key: number; at: Point; wait: number; to: Point; turn: number };
type Kept = Prey & { key: number; slot: number; wait: number };
type Stray = { key: number; art: string; y: number };
/** `done`: a IA terminou esta refeição. Uma pasta pode esperar na fila sem estar pronta. */
type State = { at: 'wait' | 'open' | 'queue'; done: boolean };

/** Onde fica cada coisa. Em tela baixa, a pasta e o Leon encolhem. */
function planOf(width: number, height: number, top: number, floor: number, count: number) {
  const low = height < 740;
  const wide = Math.min(width, 520);
  const [pw, ph] = [Math.min(320, wide - 80), low ? 138 : 170];
  const gap = 8;
  const slot = Math.min(74, (wide - 40 - gap * (count - 1)) / count);
  const scale = slot / pw;
  const row = count > 1 ? ph * scale + 26 : 8;
  const px = (width - pw) / 2;
  const py = height - floor - row - ph;
  const size = low ? 84 : 106;
  const leon: Place = { x: px + pw * 0.2, y: py + 34, size };
  const sky = { top: top + 182, bottom: py - 92 };
  return {
    pw, ph, px, py, scale, slot, leon, sky,
    mouth: { x: leon.x + (70 / TALL) * size, y: leon.y + ((8 - FEET) / TALL) * size },
    queue: (i: number): Point => ({ x: width / 2 + (i - (count - 1) / 2) * (slot + gap), y: height - floor - (ph * scale) / 2 }),
    pocket: (at: number): Point => ({ x: pw - 50 - (3 - at) * 47, y: at % 2 ? 10 : 22 }),
  };
}
type Plan = ReturnType<typeof planOf>;

/**
 * A espera pela IA: o Leon fica em pé na pasta aberta, caça com a língua a comida que passa, pega a cor dela e joga na pasta. Ele passa por
 * todas as refeições no mesmo ritmo, sem esperar parado em uma. Cada pasta só ganha o certo quando a refeição fica pronta de verdade, com as
 * comidas dela por cima, mesmo que já esteja na fila. Precisa estar dentro de um LeonStage.
 */
export function Hunt({ color, folders, ready, over, passing, refused = [], opening = 'deixa comigo...', closing = (f) => `${f.name.toLowerCase()}: feito!`, pile = null, floor, onEnd }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { act } = useLeon();
  const plan = planOf(width, height, insets.top, floor ?? Math.max(insets.bottom, 16) + 26, folders.length);
  const [states, setStates] = useState<State[]>(() => folders.map(() => ({ at: 'wait', done: false })));
  const [kept, setKept] = useState<Kept[][]>(() => folders.map(() => []));
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const [stray, setStray] = useState<Stray | null>(null);
  const [says, setSays] = useState(opening);
  /** As pastas vão para a pilha. O número é o lugar da que vai abrir: a da hora de agora. */
  const [opens, setOpens] = useState<number | null>(null);
  const landed = opens !== null;
  const now = { ready, over, pile, plan, onEnd, closing };
  const latest = useRef(now);
  useEffect(() => {
    latest.current = now;
  });

  useEffect(() => {
    let on = true;
    let key = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const sleep = (ms: number) => new Promise<void>((done) => {
      const t = setTimeout(() => {
        timers.delete(t);
        if (on) done();
      }, ms);
      timers.add(t);
    });
    const mark = (i: number, to: Partial<State>) => setStates((all) => all.map((s, k) => (k === i ? { ...s, ...to } : s)));
    const keep = (i: number, change: (foods: Kept[]) => Kept[]) => setKept((all) => all.map((foods, k) => (k === i ? change(foods) : foods)));
    const put = (i: number, prey: Prey, slot: number, wait: number) => keep(i, (foods) => [...foods.filter((f) => f.slot !== slot), { ...prey, key: ++key, slot, wait }]);
    const jump = (high: number, time: number, at = 0): Cue => ({ do: 'jump', at, to: latest.current.plan.leon, time, high, keep: true });

    /** Uma comida passa, e ele pega. Volta quando a língua sai. */
    const hunt = async (i: number, prey: Prey, slot: number, wait: number) => {
      const { plan } = latest.current;
      const room = plan.sky.bottom - plan.sky.top;
      const at = { x: width / 2 + Math.min(width, 520) * (0.24 + 0.1 * ((key * 0.37) % 1)), y: plan.sky.top + room * ((key * 0.618 + 0.3) % 1) };
      const inside = plan.pocket(slot);
      const flyer: Flyer = { ...prey, key: ++key, at, wait, to: { x: plan.px + inside.x, y: plan.py + inside.y }, turn: TILT[slot]! };
      setFlyers((all) => [...all.filter((f) => f.key > key - 4), flyer]);
      put(i, prey, slot, wait + LANDED);
      const s = wait / 1000;
      act([
        { do: 'watch', at: Math.min(0.3, s / 3), x: at.x + DRIFT * s * 0.6, y: at.y }, { do: 'watch', at: s * 0.7, x: at.x, y: at.y }, { do: 'face', at: Math.max(0, s - 0.5), face: 'focus' },
        { do: 'lick', at: s, x: at.x, y: at.y }, { do: 'face', at: s + 0.4, face: 'calm' }, { do: 'kick', at: s + 0.42, to: { tail: 260, tilt: 40 } },
        ...(prey.tint ? [{ do: 'paint' as const, at: s + 0.26, color: prey.tint, drops: wait >= CALM }] : []),
      ]);
      await sleep(wait);
    };
    /** O que ela não come atravessa a tela, e ele só olha. */
    const refuse = async (what: Refusal) => {
      const { top, bottom } = latest.current.plan.sky;
      const y = (top + bottom) / 2;
      setStray({ key: ++key, art: foodOf(what.food)?.art ?? 'prato', y });
      act([0.2, 0.5, 0.8, 1.1].map((at, i): Cue => ({ do: 'watch', at, x: width * (0.85 - i * 0.2), y })));
      act([{ do: 'face', at: 0.35, face: 'wide' }, { do: 'kick', at: 0.55, to: { tail: -420, shiftX: -120 } }, { do: 'kick', at: 0.8, to: { tail: 420 } }, { do: 'side', at: 1.5, side: 1 }, { do: 'face', at: 1.6, face: 'calm' }]);
      await sleep(400);
      setSays(`${what.label}, não!`);
      await sleep(1250);
    };

    const run = async () => {
      if (!reduce) act([{ do: 'jump', at: 0.1, to: latest.current.plan.leon, time: 0.6, high: 130 }, { do: 'face', at: 0.1, face: 'calm' }, { do: 'side', at: 0.72, side: 1 }], true);
      else act([{ do: 'put', to: latest.current.plan.leon }, { do: 'side', side: 1 }, { do: 'look', x: 0.5, y: -0.2 }], true);
      await sleep(250);
      const visits = folders.map(() => 0);
      const done = folders.map(() => false);
      const shooed = new Set<string>();
      const alone = folders.length === 1;
      const isReady = (i: number) => Boolean(latest.current.ready[i]);
      /** As comidas de verdade ficam, e as que só passaram saem. `caught`: as que ele já pegou, pela ordem. */
      const finish = (i: number, caught = new Set<number>()) => {
        const real = latest.current.ready[i]!.slice(0, POCKET.length);
        keep(i, (foods) => [
          ...foods.filter((f) => caught.has(POCKET.indexOf(f.slot))),
          ...real.flatMap((prey, n): Kept[] => (caught.has(n) ? [] : [{ ...prey, key: ++key, slot: POCKET[n]!, wait: n * 50 }])),
        ]);
        done[i] = true;
      };
      /** O que ficou pronto com a pasta já na fila ganha o certo ali mesmo. */
      const settle = (but = -1) => folders.forEach((_, i) => {
        if (i === but || done[i] || !visits[i] || !isReady(i)) return;
        finish(i);
        mark(i, { done: true });
      });

      /** Uma parada em uma refeição: algumas comidas e, no máximo, uma recusa. */
      const visit = async (i: number) => {
        const name = folders[i]!.name.toLowerCase();
        const again = visits[i]! > 0;
        const start = visits.every((n) => n === 0);
        const waiting = visits.filter((n, k) => n === 0 && k !== i).length;
        mark(i, { at: 'open' });
        if (!start) setSays(again ? `mais um pouco: ${name}` : waiting ? `agora: ${name}` : `por último: ${name}`);
        await sleep(start ? 450 : 260);

        const caught = new Set<number>();
        const shoo = refused.find((r) => !shooed.has(r.id) && (alone || r.kinds.includes(folders[i]!.kind)));
        for (let n = 0; ; n++) {
          const real = latest.current.ready[i];
          if (reduce) {
            if (real) break;
            await sleep(200);
            continue;
          }
          const most = !real ? (alone ? Infinity : CATCHES) : latest.current.over && waiting > 2 ? HURRY : READY;
          // Chegou no meio: pelo menos uma comida de verdade ele ainda pega.
          if (real ? caught.size >= Math.min(real.length, n >= most ? 1 : most) : n >= most) break;
          if (shoo && !shooed.has(shoo.id) && n === 1 && !(latest.current.over && shooed.size)) {
            shooed.add(shoo.id);
            await refuse(shoo);
            setSays(`${name}...`);
          }
          const now = latest.current.ready[i];
          if (now) {
            const next = now.findIndex((_, k) => !caught.has(k));
            if (next < 0 || next >= POCKET.length) break;
            caught.add(next);
            await hunt(i, now[next]!, POCKET[next]!, QUICK);
          } else {
            const foods = passing[i] ?? [];
            const at = visits[i]! * CATCHES + n;
            if (foods.length) await hunt(i, foods[at % foods.length]!, POCKET[at % POCKET.length]!, CALM);
            else await sleep(CALM);
          }
          settle(i);
        }
        if (!reduce) await sleep(LANDED - 200);
        visits[i]!++;

        const full = isReady(i);
        if (full) {
          finish(i, caught);
          await sleep(reduce ? 200 : 140);
          mark(i, { done: true });
          setSays(latest.current.closing(folders[i]!));
          haptic.select();
        }
        const last = done.every(Boolean);
        const quick = latest.current.over;
        if (!reduce) act([
          ...(full ? [{ do: 'face' as const, at: 0.05, face: 'happy' as const }] : []), { do: 'paint', at: 0.1, color: null },
          ...(last ? [{ do: 'hop' as const, at: 0.2, power: 0.6 }] : alone ? [] : [jump(quick ? 90 : 140, quick ? 0.45 : 0.6, 0.2), { do: 'face' as const, at: 0.9, face: 'calm' as const }]),
        ]);
        if (full) await sleep(quick ? 200 : SHUT);
        if (!alone) mark(i, { at: 'queue' });
        await sleep(last ? QUEUE : quick ? 240 : 360);
        settle();
      };

      while (!done.every(Boolean)) {
        // Na ordem do dia, e de novo nas que a IA ainda não terminou.
        const open = folders.map((_, i) => i).filter((i) => !done[i]);
        await visit(reduce ? open[0]! : open.reduce((a, b) => (visits[b]! < visits[a]! ? b : a)));
      }
      // A resposta inteira pode chegar depois da última refeição: o servidor ainda está conferindo.
      for (let n = 0; !latest.current.over; n++) {
        await sleep(100);
        if (n === 12) setSays('conferindo tudo...');
        if (!reduce && n % 24 === 12) act([{ do: 'look', at: 0, x: n % 48 === 12 ? 0.7 : -0.4, y: 0.7 }, { do: 'kick', at: 0.2, to: { tail: 260 } }]);
      }
      const { pile, plan } = latest.current;
      if (pile && !reduce) {
        const order = sortMeals(pile);
        setOpens(Math.max(0, order.indexOf(nextMeal(order, EMPTY_DAY, new Date())!)));
        setSays('');
        const to = landing.leon;
        act([{ do: 'jump', at: 0.05, to: to ? { ...to, size: 46 } : plan.leon, time: 0.8, high: 110 }, { do: 'face', at: 0.1, face: 'happy' }, { do: 'hop', at: 1, power: 0.45 }]);
        await sleep(FLIGHT + folders.length * 60 + 160);
      } else if (reduce) await sleep(500);
      latest.current.onEnd();
    };
    void run();
    return () => {
      on = false;
      timers.forEach(clearTimeout);
    };
    // A caçada é uma só, do começo ao fim. O que muda no caminho chega por `latest`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const order = landed && pile ? sortMeals(pile) : [];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {says !== '' && (
        <View style={[styles.says, { top: insets.top + 62 }]} accessibilityLiveRegion="polite">
          <Animated.Text key={says} entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={[styles.saysText, { color }]} numberOfLines={2} maxFontSizeMultiplier={1.1}>
            {says}
          </Animated.Text>
        </View>
      )}
      {folders.length > 1 && !landed && folders.map((f, i) => {
        const at = plan.queue(i);
        const tall = plan.ph * plan.scale;
        return (
          <Animated.View key={f.id} entering={reduce ? undefined : FadeIn.duration(TIME.swap).delay(i * 60)} exiting={FadeOut.duration(TIME.fade)} style={[styles.slot, { left: at.x - plan.slot / 2, top: at.y - tall / 2, width: plan.slot, height: tall }]}>
            <MealMark kind={f.kind} color={styles.slotMark.color} size={plan.slot * 0.34} />
          </Animated.View>
        );
      })}
      {folders.map((f, i) => states[i]!.at !== 'wait' && !landed && <OpenFolder key={f.id} folder={f} index={i} state={states[i]!} foods={kept[i]!} plan={plan} reduce={reduce} />)}
      {stray && !reduce && <Passing key={stray.key} art={stray.art} y={stray.y} width={width} />}
      {flyers.map((f) => <Flying key={f.key} flyer={f} mouth={plan.mouth} />)}
      {order.map((meal, slot) => {
        const i = folders.findIndex((f) => f.id === meal.id);
        return <Landing key={meal.id} meal={meal} slot={slot} open={opens ?? 0} count={order.length} from={plan.queue(Math.max(0, i))} scale={plan.scale} delay={Math.max(0, i) * 60} />;
      })}
    </View>
  );
}

/** A pasta em que a comida cai. Entra por baixo, fecha com um certo e encolhe para o lugar dela na fila. */
function OpenFolder({ folder, index, state, foods, plan, reduce }: { folder: Folder; index: number; state: State; foods: Kept[]; plan: Plan; reduce: boolean }) {
  const rise = useSharedValue(reduce ? 1 : 0);
  const shut = useSharedValue(0);
  const away = useSharedValue(0);
  const squash = useSharedValue(0);
  const [face, back] = [FACE[Math.min(index, FACE.length - 1)]!, BACK[Math.min(index, BACK.length - 1)]!];
  const { pw, ph, px, py, scale } = plan;
  const to = plan.queue(index);
  useEffect(() => {
    if (!reduce) rise.set(withSpring(1, { damping: 13, stiffness: 130 }));
    // Entra uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!state.done) return;
    shut.set(reduce ? 1 : withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }));
    if (!reduce) squash.set(withSequence(withTiming(1, { duration: 90 }), withSpring(0, { damping: 8, stiffness: 260 })));
  }, [reduce, shut, squash, state.done]);
  useEffect(() => {
    // Vai para a fila e, se a IA ainda não terminou, pode voltar.
    const to = state.at === 'queue' ? 1 : 0;
    away.set(reduce ? to : withTiming(to, { duration: QUEUE, easing: Easing.inOut(Easing.cubic) }));
  }, [away, reduce, state.at]);
  const body = useAnimatedStyle(() => {
    const [k, s] = [away.get(), squash.get()];
    const [x, y] = [px + pw / 2, py + ph / 2 + (1 - rise.get()) * 420 + s * 6];
    const size = 1 + (scale - 1) * k;
    return {
      transform: [
        { translateX: x + (to.x - x) * k - pw / 2 }, { translateY: y + (to.y - y) * k - 150 * Math.sin(Math.PI * k) * (1 - k) - ph / 2 },
        { rotate: `${-7 * Math.sin(Math.PI * k)}deg` }, { scaleX: size * (1 + 0.03 * s) }, { scaleY: size * (1 - 0.04 * s) },
      ],
    };
  });
  const inside = useAnimatedStyle(() => ({ transform: [{ translateY: 20 * shut.get() }] }));
  const flap = useAnimatedStyle(() => ({ transform: [{ translateY: -16 * shut.get() }] }));
  const check = useAnimatedStyle(() => ({ opacity: shut.get(), transform: [{ scale: shut.get() }] }));
  return (
    <Animated.View style={[look.folder, { width: pw, height: ph }, body]}>
      <Svg width={pw} height={ph + 32} style={look.back}>
        <Path d={EAR[folder.kind]} transform={`translate(${(pw - EAR_WIDTH) * 0.56} 8)`} fill={back} fillRule="evenodd" />
        <Rect y={32} width={pw} height={ph} rx={20} fill={back} />
      </Svg>
      <Animated.View style={[look.fill, inside]}>
        {foods.map((f) => <Dropped key={f.key} food={f} at={plan.pocket(f.slot)} reduce={reduce} />)}
      </Animated.View>
      <View style={look.mask}>
        <Animated.View style={[look.flap, { backgroundColor: face, height: ph }, flap]} />
        <Text style={look.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1}>
          {folder.name}
        </Text>
        <Animated.View style={[look.check, check]}>
          <MaterialCommunityIcons name="check-bold" size={22} color="#ff9d2e" />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const POCKETED = 76;
/** A comida dentro da pasta. Só aparece quando a que vem voando chega. */
function Dropped({ food, at, reduce }: { food: Kept; at: Point; reduce: boolean }) {
  const shown = useSharedValue(reduce ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    shown.set(withDelay(food.wait, withTiming(1, { duration: 1 })));
    pop.set(withDelay(food.wait, withSequence(withTiming(1.16, { duration: 70 }), withSpring(1, { damping: 9, stiffness: 260 }))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ rotate: `${TILT[food.slot]}deg` }, { scale: pop.get() }] }));
  return (
    <Animated.View exiting={reduce ? undefined : FadeOut.duration(TIME.fade)} style={[look.food, { left: at.x - POCKETED / 2, top: at.y - POCKETED / 2 }, style]}>
      <FoodArt art={food.art} size={POCKETED} />
    </Animated.View>
  );
}

/** Uma comida no ar: passa devagar, a língua puxa até a boca, e ele joga na pasta. */
function Flying({ flyer, mouth }: { flyer: Flyer; mouth: Point }) {
  const { at, wait, to, turn } = flyer;
  const clock = useSharedValue(0);
  const total = wait + LANDED;
  useEffect(() => {
    clock.set(withTiming(total, { duration: total, easing: Easing.linear }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const t = clock.get();
    const held = wait + CAUGHT;
    const float = (ms: number) => 7 * Math.sin(ms / 430 + at.x) * Math.min(1, Math.max(0, (wait - ms) / 300));
    let [x, y, size, rotate] = [at.x + (DRIFT * Math.max(0, wait - t)) / 1000, at.y + float(t), 1, 8 * Math.sin(t / 520 + at.x)];
    if (t > held) {
      const k = Math.min(1, (t - held) / PULL) ** 1.6;
      x = at.x + (mouth.x - at.x) * k;
      y = at.y + (mouth.y - at.y) * k;
      size = 1 - 0.25 * k;
      rotate *= 1 - k;
    }
    if (t > held + PULL) {
      const k = (t - held - PULL) / TOSS;
      x = mouth.x + (to.x - mouth.x) * k;
      y = mouth.y + (to.y - mouth.y) * k * k - 150 * Math.sin(Math.PI * k) * (1 - 0.35 * k);
      size = 0.75 + (POCKETED / SIZE - 0.75) * k;
      rotate = (360 + turn) * k;
    }
    const come = Math.min(1, t / 260);
    return { opacity: t >= total ? 0 : come, transform: [{ translateX: x - SIZE / 2 }, { translateY: y - SIZE / 2 }, { rotate: `${rotate}deg` }, { scale: size * (0.6 + 0.4 * come) }] };
  });
  return (
    <Animated.View style={[look.folder, style]}>
      <FoodArt art={flyer.art} size={SIZE} />
    </Animated.View>
  );
}

/** O que ela não come: cruza a tela sem ninguém pegar. */
function Passing({ art, y, width }: { art: string; y: number; width: number }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.set(withTiming(1, { duration: 2100, easing: Easing.linear }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: width + 10 - (width + 110) * k.get() }, { translateY: y - SIZE / 2 + 9 * Math.sin(k.get() * 8) }, { rotate: `${-8 + 6 * Math.sin(k.get() * 11)}deg` }] }));
  return (
    <Animated.View style={[look.folder, style]}>
      <FoodArt art={art} size={SIZE} />
    </Animated.View>
  );
}

/** A pasta pronta salta da fila e cresce até o lugar dela na aba Dieta. */
function Landing({ meal, slot, open, count, from, scale, delay }: { meal: Meal; slot: number; open: number; count: number; from: Point; scale: number; delay: number }) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(window.width, 560) - 32;
  const { depth, side, y, height } = placeOf(slot, open, count, FRONT);
  const pile = landing.pile ?? { x: (window.width - width) / 2, y: insets.top + 226 };
  const at = { x: pile.x + width / 2, y: pile.y + y + height / 2 };
  const fly = useSharedValue(0);
  useEffect(() => {
    fly.set(withDelay(delay, withTiming(1, { duration: FLIGHT, easing: Easing.inOut(Easing.cubic) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const small = (scale * Math.min(320, Math.min(window.width, 520) - 80)) / width;
  const style = useAnimatedStyle(() => {
    const k = fly.get();
    return { transform: [{ translateX: from.x + (at.x - from.x) * k - width / 2 }, { translateY: from.y + (at.y - from.y) * k - 60 * Math.sin(Math.PI * k) - height / 2 }, { scale: small + (1 - small) * k }] };
  });
  const full = meal.options.find((o) => o.items.length > 0);
  return (
    <Animated.View style={[look.folder, style]}>
      <MealFolder name={meal.name} kind={meal.kind} time={meal.time} meta={metaOf(meal)} foods={full?.items ?? []} done={false} width={width} height={height} depth={depth} side={side} />
    </Animated.View>
  );
}

const look = StyleSheet.create({
  folder: { position: 'absolute', left: 0, top: 0 },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  back: { position: 'absolute', left: 0, top: -32 },
  /** A frente sobe ao fechar: o que sobra embaixo não pode aparecer. */
  mask: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 20, overflow: 'hidden' },
  flap: { position: 'absolute', left: 0, right: 0, top: 34, borderRadius: 20, boxShadow: '0 -3px 10px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.4)' },
  name: { position: 'absolute', left: 20, right: 70, bottom: 20, fontFamily: fonts.title, fontSize: 27, lineHeight: 32, letterSpacing: -0.5, color: INK },
  check: { position: 'absolute', right: 18, bottom: 18, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: INK },
  food: { position: 'absolute' },
});
const useStyles = themed(({ colors }) => ({
  says: { position: 'absolute', left: 24, right: 24, height: 84, alignItems: 'center', justifyContent: 'center' },
  saysText: { textAlign: 'center', fontFamily: fonts.handwriting, fontSize: 36, lineHeight: 41, transform: [{ rotate: '-3deg' }] },
  slot: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.cardBorder },
  slotMark: { color: colors.cardBorder },
}));
