import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useAiGate } from '@/components/diet/ai-gate';
import { Care } from '@/components/diet/care';
import { leave } from '@/components/diet/header';
import { FoodArt } from '@/components/diet/art';
import { landing } from '@/components/diet/landing';
import { Composer } from '@/components/diet/talk/composer';
import { Hunt, preyOf } from '@/components/diet/talk/hunt';
import { INVITE_LEON } from '@/components/diet/talk/invite';
import { Plate, PLACES, type Bit, type PlateAt } from '@/components/diet/talk/plate';
import { Answers, artOfFood, QUESTIONS } from '@/components/diet/talk/steps';
import { LeonStage, useLeon } from '@/components/leon/stage';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Glow } from '@/components/onboarding/glow';
import { DirectionContext, Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { notify } from '@/components/toast';
import type { Cue } from '@/leon/engine';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useCare } from '@/nutrition/care';
import { isBlank, type Diet, type Wishes } from '@/nutrition/diet';
import { saveDiet, useEater, useSavedDiet, type Eater } from '@/nutrition/diet-store';
import { answered, DIET_FAILS, dietFrom, heard, leonLine, likesFor, MAX_SAID, NO_FOOD, NO_WISHES, answeredFor, orderFor, passing, readyDiet, refusals, routineOf, shareOf, stepsOf, type DietFail, type Part, type StepId } from '@/nutrition/talk';
import { demoSaid } from '@/nutrition/talk-demo';
import { askLeon, celebrate, usePass, type Pass } from '@/nutrition/talk-store';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';

const PERCH = 44;
/** A escolha única avança sozinha, depois de a comida chegar ao prato. */
const ADVANCE = 620;

/** A conversa com o Leon: uma pergunta por tela, e no fim a dieta pronta. */
export default function ConversaScreen() {
  const styles = useStyles();
  const { modalities } = useTheme();
  const { user } = useAuth();
  const uid = user?.uid;
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const pass = usePass(uid);
  const care = useCare(uid);
  const { color } = modalities.meal;
  if (pass === null) return <Redirect href="/dieta" />;
  const broken = saved.status === 'error' || eater.status === 'error';
  return (
    <View style={styles.screen}>
      <Glow color={color} strength={0.2} />
      {broken ? (
        <View style={styles.broken}>
          <Text style={styles.text}>Não deu para carregar a sua dieta. Confira a internet.</Text>
          <TextButton label="Voltar" onPress={leave} />
        </View>
      ) : care.clear === false ? (
        <Care color={color} onClear={care.say} />
      ) : (
        care.clear && pass && saved.status === 'ready' && eater.status === 'ready' && (
          <LeonStage>
            <Talk uid={uid} pass={pass} who={eater.value} diet={saved.value} color={color} />
          </LeonStage>
        )
      )}
    </View>
  );
}

type Phase = { at: 'ask' } | { at: 'making'; made?: { diet: Diet; note: string } } | { at: 'fail'; why: DietFail };

/** O que já estava respondido volta para o prato. */
function bitsOf(w: Wishes, who: Eater): (Bit | null)[] {
  const foods = [
    ...likesFor(who.avoid).filter((c) => w.likes.includes(c.id)).map((c) => ({ id: c.id, art: artOfFood(c.food) })),
    ...(w.fruit === 'almoco' || w.fruit === 'lanche' ? [{ id: 'fruta', art: artOfFood(w.fruit === 'almoco' ? 'manga' : 'morango') }] : []),
    ...(w.sweet === 'almoco' || w.sweet === 'jantar' ? [{ id: 'doce', art: artOfFood('chocolate-ao-leite') }] : []),
  ];
  return Array.from({ length: PLACES }, (_, i) => foods[i] ?? null);
}

function Talk({ uid, pass, who, diet, color }: { uid: string | undefined; pass: Pass; who: Eater; diet: Diet | null; color: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const { width, height } = useWindowDimensions();
  const { act, root } = useLeon();
  const [meals] = useState(() => routineOf(diet?.meals ?? [], who.routine));
  const [w, setW] = useState<Wishes>(() => diet?.wishes ?? NO_WISHES);
  const [bits, setBits] = useState(() => bitsOf(w, who));
  const [step, setStep] = useState<StepId>('likes');
  const [way, setWay] = useState<1 | -1>(1);
  const [phase, setPhase] = useState<Phase>(() => (pass.diets === 0 ? { at: 'fail', why: 'limite' } : { at: 'ask' }));
  const [parts, setParts] = useState<Part[]>([]);
  const [track, setTrack] = useState(0);
  const bar = useRef<ComponentRef<typeof View>>(null);
  const ai = useAiGate(uid, color);
  const waiting = useRef<{ stop: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const eats = { kinds: [...new Set(meals.map((m) => m.kind))], goals: who.goals, avoid: who.avoid };
  const steps = stepsOf(w, eats);
  const at = Math.max(0, steps.indexOf(step));
  const share = shareOf(steps, at);
  const asking = phase.at === 'ask';
  const made = phase.at === 'making' ? phase.made : undefined;

  const peek = Math.min(228, Math.max(132, height * 0.265));
  const wide = Math.min(width, 520);
  const rest: PlateAt = { x: width / 2, y: height - peek + 186, radius: 186 };
  const last = phase.at === 'ask' && step === 'more';
  /** Na última pergunta, o prato inteiro fica entre ela e o botão. */
  const [foot, setFoot] = useState(260);
  const gap = { top: insets.top + 196, bottom: height - foot - 14 };
  const middle: PlateAt = { x: width / 2, y: Math.max(insets.top + 210, height * 0.44), radius: Math.min(164, wide * 0.42) };
  const center: PlateAt = last ? { x: width / 2, y: (gap.top + gap.bottom) / 2, radius: Math.max(50, Math.min(150, (gap.bottom - gap.top) / 2)) } : middle;

  // ---------- O Leon ----------

  const perched = useRef(false);
  const [mouth, setMouth] = useState({ x: 0, y: 0 });
  const stand = (cues: Cue[] = []) => {
    if (!root.current) return;
    bar.current?.measureLayout(root.current, (x, y, full) => {
      const to = { x: x + Math.max(PERCH / 2, full * share), y: y + 1, size: PERCH };
      const side = share > 0.5 ? -1 : 1;
      // Da primeira vez, ele pula do convite da aba Dieta, que ainda está sumindo.
      const start = landing.start;
      landing.start = null;
      act([...(start ? [{ do: 'put' as const, to: { ...start, size: INVITE_LEON } }] : []), perched.current ? { do: 'walk', to, time: 0.55 } : { do: 'jump', at: 0.1, to, time: 0.6, high: 40 }, { do: 'face', at: 0.1, face: 'calm' }, { do: 'side', at: 0.65, side }, { do: 'look', at: 0.7, x: 0.4, y: 0.8 }, ...cues], true);
      perched.current = true;
      setMouth({ x: to.x + side * PERCH * 0.3, y: to.y - PERCH * 0.55 });
    });
  };
  const moves = () => {
    if (phase.at === 'ask') return stand();
    perched.current = false;
    const feet = { x: center.x, y: center.y + 46, size: 92 };
    // Montando, quem dirige é a caçada.
    if (phase.at === 'making') return;
    act([{ do: 'jump', at: 0.1, to: feet, time: 0.5, high: 60 }, { do: 'face', at: 0.6, face: 'wide' }, { do: 'look', at: 0.7, x: 0.1, y: 0.9 }], true);
  };
  const latest = useRef(moves);
  useEffect(() => {
    latest.current = moves;
  });
  useEffect(() => latest.current(), [phase.at, step, track]);

  const eatIt = () => {
    if (reduce) return;
    act([{ do: 'lick', at: 0.16, x: width / 2, y: insets.top + BITE_AT, hold: 0.06 }, { do: 'face', at: 0.4, face: 'happy' }, { do: 'hop', at: 0.6, power: 0.4 }, { do: 'face', at: 1.5, face: 'calm' }]);
  };

  // ---------- Andar ----------

  const go = (to: StepId, direction: 1 | -1) => {
    clearTimeout(timer.current);
    setWay(direction);
    setStep(to);
  };
  const next = (from: Wishes = w) => {
    const all = stepsOf(from, eats);
    const to = all[all.indexOf(step) + 1];
    if (to) go(to, 1);
  };
  const back = () => {
    clearTimeout(timer.current);
    // A dieta já chegou e as pastas estão fechando: voltar agora a perderia.
    if (made) return;
    if (phase.at === 'making') {
      waiting.current?.stop();
      waiting.current = null;
      return setPhase({ at: 'ask' });
    }
    if (phase.at === 'fail' && phase.why !== 'limite') return setPhase({ at: 'ask' });
    const before = steps[at - 1];
    if (phase.at === 'ask' && before) go(before, -1);
    else leave();
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  useEffect(() => () => {
    clearTimeout(timer.current);
    waiting.current?.stop();
  }, []);

  // ---------- Responder ----------

  const pick: Parameters<typeof Answers>[0]['onPick'] = (patch, { food, bite, from, next: ahead } = {}) => {
    haptic.select();
    const now = { ...w, ...patch };
    setW(now);
    if (food) setBits((all) => {
      const without = all.map((b) => (b?.id === food.id ? null : b));
      const free = without.indexOf(null);
      return food.off || free < 0 ? without : without.map((b, i) => (i === free ? { id: food.id, art: artOfFood(food.food), from: from?.size ? from : undefined } : b));
    });
    if (bite) {
      setBitten((last) => ({ id: bite, key: (last?.key ?? 0) + 1 }));
      eatIt();
    } else if (!food?.off) act([{ do: 'hop', at: 0.1, power: 0.45 }, { do: 'face', at: 0.12, face: 'happy' }, { do: 'face', at: 1.1, face: 'calm' }]);
    clearTimeout(timer.current);
    if (ahead) timer.current = setTimeout(() => next(now), reduce ? 150 : bite ? 1000 : ADVANCE);
  };
  const [bitten, setBitten] = useState<{ id: string; key: number } | null>(null);
  const write = (text: string) => setW({ ...w, said: { ...w.said, [step]: text } });
  const send = () => {
    haptic.tap();
    const known = step === 'no' ? heard(w.said.no ?? '').filter((id) => !w.no.includes(id)) : [];
    const now = known.length ? { ...w, no: [...w.no.filter((x) => x !== 'tudo'), ...known] } : w;
    setW(now);
    if (known[0]) {
      setBitten((last) => ({ id: known[0]!, key: (last?.key ?? 0) + 1 }));
      eatIt();
      timer.current = setTimeout(() => next(now), reduce ? 150 : 1000);
    } else next(now);
  };

  // ---------- Montar ----------

  const make = async () => {
    haptic.success();
    setParts([]);
    setPhase({ at: 'making' });
    const wishes = answeredFor(w, eats.kinds);
    const order = orderFor(wishes, eats, meals);
    const asked = askLeon(uid, pass, order, () => demoSaid(order), setParts);
    waiting.current = asked;
    const said = await asked.answer;
    // Ela voltou antes de chegar.
    if (waiting.current !== asked) return;
    const made = typeof said === 'string' ? null : dietFrom(said, wishes, eats, meals);
    waiting.current = null;
    if (!made || typeof said === 'string') return setPhase({ at: 'fail', why: typeof said === 'string' ? said : 'erro' });
    setPhase({ at: 'making', made: { diet: made, note: said.note } });
  };
  const use = (made: Diet, note: string, landed = false) => {
    haptic.success();
    saveDiet(uid, made);
    celebrate(note, landed);
    if (diet && !diet.meals.every(isBlank)) notify('Dieta nova', { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    router.dismissTo('/dieta');
  };

  /** O que já se sabe de cada refeição: as notícias do meio do caminho e, no fim, a dieta. */
  const ready = meals.map((m, i) => {
    const items = made?.diet.meals.find((x) => x.id === m.id)?.options.find((o) => o.items.length > 0)?.items;
    const part = parts.find((p) => p.meal === `m${i + 1}`);
    return items ? items.map((x) => preyOf(x.food, x)) : part ? part.foods.map((id) => preyOf(id)) : null;
  });
  const passes = phase.at === 'making' ? passing(readyDiet(answeredFor(w, eats.kinds), eats, meals), who.avoid, w, w.said.no).map((foods) => foods.map((id) => preyOf(id))) : [];
  const line = leonLine(step, w);
  const perch = Math.max(PERCH / 2, track * share);
  const right = share > 0.5;
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      {phase.at !== 'fail' && <Plate bits={bits} rest={rest} center={center} stage={phase.at === 'ask' ? (last ? 'whole' : 'rest') : 'gone'} hidden={asking && typing} />}
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable style={styles.back} onPress={back} disabled={Boolean(made)} accessibilityRole="button" accessibilityLabel="Voltar">
          <MaterialCommunityIcons name="chevron-left" size={30} color={colors.text} />
        </Pressable>
        <View style={[styles.way, !asking && styles.gone]} onLayout={(e) => setTrack(e.nativeEvent.layout.width)}>
          {asking && track > 0 && (
            <Animated.Text
              key={line} entering={reduce ? undefined : FadeIn.duration(TIME.swap).delay(250)} numberOfLines={1} maxFontSizeMultiplier={1.1}
              style={[styles.line, { color }, right ? { right: track - perch + PERCH * 0.72, textAlign: 'right' } : { left: perch + PERCH * 0.72 }]}>
              {line}
            </Animated.Text>
          )}
          <View ref={bar} collapsable={false} style={styles.track} accessibilityRole="progressbar" aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100} accessibilityLabel="Progresso">
            <Animated.View style={[styles.fill, { width: `${share * 100}%`, backgroundColor: color, transitionProperty: 'width', transitionDuration: 500 }]} />
          </View>
        </View>
      </View>

      {asking ? (
        <DirectionContext.Provider value={way}>
          <View style={styles.skip}>
            {step !== 'more' && (
              <Pressable style={styles.skipTouch} onPress={() => next()} accessibilityRole="button">
                <Text style={styles.skipText}>Pular</Text>
              </Pressable>
            )}
          </View>
          <ScrollView key={step} style={styles.flex} contentContainerStyle={[styles.content, { paddingBottom: typing ? 16 : peek * 0.5 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Reveal>
              <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
                {QUESTIONS[step]}
              </Text>
            </Reveal>
            <Answers step={step} wishes={w} who={eats} color={color} onPick={pick} />
          </ScrollView>
          {bitten && !reduce && <Bite key={bitten.key} art={artOfFood(NO_FOOD[bitten.id]!)} from={{ x: width / 2, y: insets.top + BITE_AT }} to={mouth} onDone={() => setBitten(null)} />}
          <View onLayout={(e) => last && setFoot(e.nativeEvent.layout.height)} style={[styles.foot, { paddingBottom: typing ? 10 : Math.max(insets.bottom, 16) + 8 }]}>
            {step === 'more' ? (
              <>
                <Composer value={w.said.more ?? ''} onChange={write} color={color} most={MAX_SAID} placeholder="Escreva aqui" />
                <Cta label="Montar minha dieta" color={color} onPress={() => ai.run(() => void make())} />
              </>
            ) : (
              <Composer value={w.said[step] ?? ''} onChange={write} onSend={send} ready={answered(w, step)} color={color} most={MAX_SAID} />
            )}
          </View>
        </DirectionContext.Provider>
      ) : phase.at === 'fail' ? (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={[styles.fail, { paddingTop: center.y + 70 - insets.top - 68, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <Text style={styles.failText}>{DIET_FAILS[phase.why]}</Text>
          <View style={styles.failFoot}>
            {phase.why === 'fora' || phase.why === 'ajuda' ? (
              <Cta label="Voltar" color={color} onPress={back} />
            ) : (
              <>
                {phase.why !== 'limite' && phase.why !== 'plano' && <Cta label="Tentar de novo" color={color} onPress={() => ai.run(() => void make())} />}
                <TextButton label="Usar uma dieta pronta" onPress={() => use(readyDiet(answeredFor(w, eats.kinds), eats, meals), '')} />
              </>
            )}
          </View>
        </Animated.View>
      ) : (
        <Hunt
          color={color} folders={meals} ready={ready} over={Boolean(made)} passing={passes} refused={refusals(w, who.avoid)} pile={made?.diet.meals}
          onEnd={() => made && use(made.diet, made.note, !reduce)}
        />
      )}
      {ai.dialog}
    </KeyboardAvoidingView>
  );
}

/** O que ela não come aparece grande, e o Leon puxa com a língua. */
function Bite({ art, from, to, onDone }: { art: string; from: { x: number; y: number }; to: { x: number; y: number }; onDone: () => void }) {
  const grow = useSharedValue(0);
  const pull = useSharedValue(0);
  const end = useRef(onDone);
  useEffect(() => {
    grow.set(withSpring(1, { damping: 12, stiffness: 420 }));
    // Sai junto com a língua, que volta depois de encostar.
    pull.set(withDelay(320, withSequence(withTiming(1, { duration: 170, easing: Easing.in(Easing.quad) }, () => scheduleOnRN(end.current)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const k = pull.get();
    return { opacity: Math.min(1, grow.get() * 2), transform: [{ translateX: interpolate(k, [0, 1], [from.x, to.x]) - BITE / 2 }, { translateY: interpolate(k, [0, 1], [from.y, to.y]) - BITE / 2 }, { scale: (0.5 + 0.5 * grow.get()) * (1 - 0.85 * k) }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }, style]} aria-hidden>
      <FoodArt art={art} size={BITE} />
    </Animated.View>
  );
}
const BITE = 120;
const BITE_AT = 370;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  flex: { flex: 1 },
  gone: { opacity: 0 },
  broken: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  text: { textAlign: 'center', fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.text },
  header: { flexDirection: 'row', alignItems: 'flex-end', width: '100%', maxWidth: 520, alignSelf: 'center', paddingLeft: 8, paddingRight: 16 },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  way: { flex: 1, height: 62, justifyContent: 'flex-end', paddingBottom: 20, marginLeft: 6 },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
  line: { position: 'absolute', bottom: 31, fontFamily: fonts.handwriting, fontSize: 20, lineHeight: 25, transform: [{ rotate: '-2deg' }] },
  skip: { width: '100%', maxWidth: 520, alignSelf: 'center', height: 32, alignItems: 'flex-end', paddingRight: 16 },
  skipTouch: { minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, marginTop: -10, alignItems: 'flex-end', justifyContent: 'center' },
  skipText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSecondary },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, gap: 22 },
  question: { textAlign: 'center', fontFamily: fonts.title, fontSize: 31, lineHeight: 36, letterSpacing: -0.9, color: colors.text },
  foot: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  fail: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  failText: { textAlign: 'center', fontFamily: fonts.titleMedium, fontSize: 19, lineHeight: 26, color: colors.text },
  failFoot: { marginTop: 'auto', gap: 4 },
}));
