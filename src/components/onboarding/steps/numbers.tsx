import { useEffect, useRef, useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { CountUp } from '@/components/count-up';
import { ARRIVE, LeonSpot, useLeon } from '@/components/leon/stage';
import { Pressable } from '@/components/pressable';
import { LICK, TALL, type Cue, type Place } from '@/leon/engine';
import { AVOCADO_TOP, BLOCK_TOP, blocks, BLOCKS, GROUND, RING, TOASTER_TOP, WATER_TOP, WORLD_WIDTH } from '@/leon/world-state';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { cups, needsFromAnswers, type Needs } from '@/nutrition/needs';
import { ageOn, formatHeight, formatWeight, visibleSteps, type Answers, type Goal } from '@/onboarding/flow';
import { MEALS, MODALITY_OPTIONS } from '@/onboarding/options';
import { fonts, themed, useTheme } from '@/theme';
import { WriteOn } from '../handwriting';
import { Reveal } from '../reveal';
import { useStep } from '../step';

type Area = { width: number; height: number };
const useArea = () => {
  const [area, setArea] = useState<Area | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea((old) => (old && old.width === width && old.height === height ? old : { width, height }));
  };
  return { area, onLayout };
};

// ---------- Fazendo as contas ----------

const GOAL_PILL: Record<Goal, string> = { perder: 'Perder gordura', ganhar: 'Ganhar massa', recomposicao: 'Mais músculo', manter: 'Manter o peso', nao_sei: 'Me sentir bem' };
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** As respostas que entram na conta, em até oito pílulas. */
function facts(a: Answers, today: Date): string[] {
  const unit = a.weightUnit;
  const trainings = MODALITY_OPTIONS.filter((m) => a.modalities.includes(m.value));
  return [
    `${ageOn(a.birth, today)} anos`,
    a.heightUnit === 'cm' ? `${formatNumber(a.heightCm / 100, 2, 2)} m` : formatHeight(a.heightCm, 'ft'),
    `${formatWeight(a.weightKg, unit)} ${unit}`,
    visibleSteps(a).includes('ritmo') ? `Meta: ${formatWeight(a.targetKg!, unit)} ${unit}` : null,
    GOAL_PILL[a.goal ?? 'nao_sei'],
    trainings.length === 1 ? trainings[0]!.label : many(trainings.length, 'treino', 'tipos de treino'),
    `${many(a.days.length, 'dia', 'dias')} por semana`,
    many(a.routine.length, 'refeição', 'refeições'),
  ].filter((f) => f !== null);
}

const FIRST_LICK = ARRIVE + 0.35;
const BETWEEN = 0.29;
const eatenAt = (i: number) => FIRST_LICK + i * BETWEEN;
const LEON = 132;

function Pill({ text, tint, x, y, mouth, i }: { text: string; tint: string; x: number; y: number; mouth: { x: number; y: number }; i: number }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const shown = useSharedValue(reduce ? 1 : 0);
  const eaten = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    shown.set(withDelay(i * 60, withSpring(1, { damping: 13, stiffness: 170 })));
    eaten.set(withDelay((eatenAt(i) + LICK.out + LICK.hold) * 1000, withTiming(1, { duration: LICK.back * 1000, easing: Easing.in(Easing.quad) })));
  }, [eaten, i, reduce, shown]);
  const style = useAnimatedStyle(() => {
    const k = eaten.get();
    return {
      opacity: k >= 1 ? 0 : Math.min(1, shown.get() * 1.4),
      transform: [{ translateX: (mouth.x - x) * k }, { translateY: (mouth.y - y) * k }, { scale: shown.get() * (1 - 0.88 * k) }],
    };
  });
  return (
    <Animated.View style={[styles.pillBox, { left: x - 90, top: y - 20 }, style]}>
      <View style={[styles.pill, { borderColor: tint, backgroundColor: `${tint}2b` }]}>
        <Text style={styles.pillText} maxFontSizeMultiplier={1.1} numberOfLines={1}>
          {text}
        </Text>
      </View>
    </Animated.View>
  );
}

const THINKING = ['quanta água…', 'quanta proteína…', 'quanta energia…'];

/** O Leon come as respostas e faz as contas. A conta em si sai na hora: esta tela é só a apresentação. */
export function MathStep() {
  const styles = useStyles();
  const { modalities } = useTheme();
  const { answers, today, next, color } = useStep();
  const reduce = useReduceMotion();
  const { area, onLayout } = useArea();
  const [list] = useState(() => facts(answers, today));
  const [phase, setPhase] = useState(-1);
  const done = eatenAt(list.length) + 0.25;
  const tints = [modalities.free, modalities.run, modalities.home, modalities.meal, modalities.crossfit, modalities.gym, modalities.meal, modalities.run].map((m) => m.color);

  // Quatro de cada lado, longe do corpo dele: duas por cima e duas por baixo.
  const middle = area ? { x: area.width / 2, y: area.height * 0.54 } : { x: 0, y: 0 };
  const rows = area ? [0.2, 0.3, 0.68, 0.78].map((k) => area.height * k) : [];
  const at = (i: number) => ({ x: middle.x + (i < 4 ? -1 : 1) * middle.x * 0.48, y: rows[i % 4]! });
  const unit = LEON / TALL;
  const mouth = (i: number) => ({ x: middle.x + (i < 4 ? -70 : 70) * unit, y: middle.y - 55 * unit });

  useEffect(() => {
    if (reduce) {
      const timer = setTimeout(() => next(), 1600);
      return () => clearTimeout(timer);
    }
    const timers = [...THINKING.map((_, i) => setTimeout(() => setPhase(i), (done + 0.1 + i * 0.7) * 1000)), setTimeout(() => next(), (done + 2.9) * 1000)];
    return () => timers.forEach(clearTimeout);
    // Um só relógio, mesmo que a tela redesenhe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cues = ({ x, y }: Place): Cue[] => {
    // De onde ele está na tela para as pílulas, que são medidas a partir desta área.
    const [dx, dy] = [x - middle.x, y - middle.y];
    const t = done - ARRIVE;
    return [
      ...list.flatMap((_, i): Cue[] => {
        const p = at(i);
        const when = eatenAt(i) - ARRIVE;
        return [
          { do: 'watch', at: when - 0.24, x: p.x + dx, y: p.y + dy },
          { do: 'lick', at: when, x: p.x + dx, y: p.y + dy },
          { do: 'face', at: when + 0.26, face: i % 2 ? 'wide' : 'focus' },
        ];
      }),
      { do: 'face', at: t, face: 'happy' }, { do: 'look', at: t, x: 0, y: 0 },
      { do: 'set', at: t + 0.1, to: { ribbons: 1 } }, { do: 'form', at: t + 0.25, form: 'apple', face: 'focus' }, { do: 'spin', at: t + 0.35, time: 0.6 },
      { do: 'form', at: t + 0.9, form: 'dumbbell' }, { do: 'spin', at: t + 1, time: 0.6, way: -1 }, { do: 'form', at: t + 1.55, form: 'timer' },
      { do: 'set', at: t + 2.05, to: { ribbons: 0 } }, { do: 'form', at: t + 2.2, form: 'chameleon', face: 'wow' }, { do: 'hop', at: t + 2.45, power: 0.8 },
    ];
  };

  return (
    <Pressable style={styles.flex} onPress={() => next()} accessibilityRole="button" accessibilityLabel="Fazendo as contas" accessibilityHint="Toque para continuar">
      <View style={styles.flex} onLayout={onLayout}>
        {area && (
          <>
            <View style={[styles.mathTitle, { top: area.height * 0.06 }]}>
              <WriteOn key={phase < 0 ? 'come' : 'conta'} text={phase < 0 && !reduce ? 'Deixa comigo' : 'Fazendo as contas'} size={40} delay={phase < 0 ? 300 : 0} />
            </View>
            {!reduce && list.map((text, i) => <Pill key={text} text={text} tint={tints[i]!} {...at(i)} mouth={mouth(i)} i={i} />)}
            <LeonSpot size={LEON} cues={cues} style={{ position: 'absolute', left: middle.x - LEON * 0.625, top: middle.y - LEON }} />
            {phase >= 0 && (
              <View style={[styles.mathTitle, { top: area.height * 0.74 }]}>
                <Reveal key={phase}>
                  <Text style={[styles.thinking, { color }]}>{THINKING[phase]}</Text>
                </Reveal>
              </View>
            )}
          </>
        )}
      </View>
    </Pressable>
  );
}

// ---------- O percurso dos números ----------

/** Espaço do nome e do número, em cima, e da frase, embaixo. */
const HEAD = 156;
const TAIL = 20;
/** Do ponto mais alto das peças à frase de baixo, na medida do desenho. */
const SPAN = { top: 730, bottom: 1760 };
const CAPTION = 1690;

type Stop = { name: string; unit: string; color: string; note: string; caption?: string; value: number; format: (n: number) => string; land: number; stay: number };

const WHY: Record<Goal, string> = { perder: 'para perder gordura', ganhar: 'para ganhar massa', recomposicao: 'para trocar gordura por músculo', manter: 'para manter', nao_sei: 'para começar bem' };

/** O Leon pula de número em número. Segue sozinho, ou na hora com um toque. */
export function JourneyStep() {
  const { answers, today, next } = useStep();
  const [needs] = useState(() => needsFromAnswers(answers, today));
  const { area, onLayout } = useArea();
  const styles = useStyles();
  useEffect(() => {
    if (!needs) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={styles.flex} onLayout={onLayout}>
      {area && needs && <Journey area={area} needs={needs} />}
    </View>
  );
}

function Journey({ area, needs }: { area: Area; needs: Needs }) {
  const { colors, modalities, dark } = useTheme();
  const styles = useStyles();
  const { answers, next, tone } = useStep();
  const { act, tag, root } = useLeon();
  const reduce = useReduceMotion();
  const frame = useRef<React.ComponentRef<typeof View>>(null);
  const [stop, setStop] = useState(-1);
  const [landed, setLanded] = useState(false);
  const [lit, setLit] = useState(0);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const meals = Math.max(1, answers.routine.length);
  const water = cups(needs.waterMl);

  const scale = Math.min(area.width / WORLD_WIDTH, (area.height - HEAD - TAIL) / (SPAN.bottom - SPAN.top));
  const spare = area.height - HEAD - TAIL - (SPAN.bottom - SPAN.top) * scale;
  const ground = HEAD + Math.max(0, spare) / 2 + (GROUND - SPAN.top) * scale;
  const left = (area.width - WORLD_WIDTH * scale) / 2;
  const px = (x: number) => left + x * scale;
  const py = (y: number) => ground + (y - GROUND) * scale;

  /** Um pulo a cada refeição, mais ligeiro para quem faz muitas. */
  const beat = Math.min(0.62, 2.6 / meals);
  const whole = (n: number) => formatNumber(n, 0);
  const stops: Stop[] = [
    { name: 'Água', unit: 'L', color: modalities.run.color, note: 'por dia', caption: `uns ${water} copos de 300 ml`, value: needs.waterMl / 100, format: (n) => formatNumber(n / 10, 1, 1), land: 0.8, stay: 4 },
    {
      name: 'Proteína', unit: 'g', color: modalities.meal.color, note: 'por dia', caption: meals > 1 ? `dividida nas suas ${meals} refeições` : 'na sua refeição do dia', value: needs.proteinG, format: whole,
      land: 0.8, stay: 2.6 + beat * (meals - 1),
    },
    { name: 'Carboidratos', unit: 'g', color: dark ? colors.gold : '#8a6100', note: 'por dia', caption: 'arroz, pão, fruta e batata', value: needs.carbsG, format: whole, land: 0.85, stay: 3.2 },
    { name: 'Gorduras boas', unit: 'g', color: modalities.free.color, note: 'por dia', caption: 'abacate, castanha, azeite e ovo', value: needs.fatG, format: whole, land: 1.1, stay: 4 },
    { name: 'Tudo isso dá', unit: 'kcal', color: modalities.crossfit.color, note: `por dia, ${WHY[answers.goal ?? 'nao_sei']}`, value: needs.kcal, format: whole, land: 0.9, stay: 4.2 },
  ];

  const script = (i: number): Cue[] => {
    const { x: ox, y: oy } = origin.current!;
    const to = (x: number, feet: number, size: number): Place => ({ x: ox + px(x), y: oy + py(feet), size: size * TALL * scale });
    if (i === 0) {
      const energy = needs.proteinG * 4 + needs.carbsG * 4 + needs.fatG * 9;
      const shares: [number, number, number] = [(needs.proteinG * 4) / energy, (needs.carbsG * 4) / energy, (needs.fatG * 9) / energy];
      return [
        { do: 'world', world: { scale, left: ox + left, ground: oy + ground, width: area.width, meals, cups: water, shares, dark } },
        { do: 'jump', at: 0.15, to: to(540, 1415, 1.35), time: 0.65, high: 560 * scale }, { do: 'look', at: 0.2, x: 0.2, y: 0.9 }, { do: 'land', at: 0.7, piece: 0 }, { do: 'face', at: 0.75, face: 'sleepy' },
        { do: 'glide', at: 0.85, to: to(540, WATER_TOP + 51, 1.35), time: 1.6 }, { do: 'face', at: 1.7, face: 'wow' }, { do: 'set', at: 1.6, to: { wag: 0.9 } }, { do: 'face', at: 2.4, face: 'happy' },
        { do: 'look', at: 2.4, x: 0.3, y: -0.4 },
      ];
    }
    if (i === 1)
      return [
        { do: 'stop', stop: 1 },
        ...blocks(meals).flatMap(({ x }, n): Cue[] => {
          const when = n === 0 ? 0.15 : 0.8 + n * beat - 0.4;
          const time = n === 0 ? 0.65 : 0.4;
          return [{ do: 'jump', at: when, to: to(x, BLOCK_TOP, 1.25), time, high: (n === 0 ? 330 : 170) * scale, spin: n === 0, keep: n > 0 }, { do: 'land', at: when + time, piece: BLOCKS + n }];
        }),
        { do: 'side', at: 0.2, side: 1 }, { do: 'look', at: 0.9, x: 0.7, y: 0.4 }, { do: 'face', at: 1 + beat * (meals - 1), face: 'happy' }, { do: 'hop', at: 1.3 + beat * (meals - 1), power: 0.7 },
      ];
    if (i === 2)
      return [
        { do: 'stop', stop: 2 }, { do: 'jump', at: 0.15, to: to(540, TOASTER_TOP + 71, 1.35), time: 0.7, high: 330 * scale }, { do: 'land', at: 0.85, piece: 2 }, { do: 'face', at: 0.95, face: 'wow' },
        { do: 'look', at: 1, x: 0.4, y: 0.6 }, { do: 'side', at: 1.5, side: -1 }, { do: 'side', at: 1.95, side: 1 }, { do: 'face', at: 2, face: 'wide' }, { do: 'paint', at: 2.3, color: '#d98a3a', drops: false },
        { do: 'face', at: 2.6, face: 'tight' },
      ];
    if (i === 3)
      return [
        { do: 'stop', stop: 3 }, { do: 'jump', at: 0.15, to: to(540, AVOCADO_TOP, 1.2), time: 0.95, high: 560 * scale, spin: true }, { do: 'land', at: 1.1, piece: 3 }, { do: 'face', at: 1.1, face: 'wow' },
        { do: 'set', at: 1.15, to: { wag: 1.1 } }, { do: 'look', at: 1.2, x: 0.2, y: 0.9 }, { do: 'paint', at: 1.8, color: null }, { do: 'face', at: 2.2, face: 'focus' }, { do: 'face', at: 3, face: 'happy' },
        { do: 'set', at: 3.1, to: { wag: 0 } },
      ];
    return [
      { do: 'stop', stop: 4 }, { do: 'jump', at: 0.15, to: to(RING.x, RING.y + 120, 1.9), time: 0.75, high: 420 * scale, spin: true }, { do: 'land', at: 0.9, piece: 4 },
      { do: 'paint', at: 0.85, color: '#ff6a2b', drops: false }, { do: 'form', at: 0.95, form: 'flame', face: 'wow' }, { do: 'look', at: 1, x: 0.1, y: -0.5 }, { do: 'face', at: 1.9, face: 'wide' },
      { do: 'face', at: 2.7, face: 'calm' }, { do: 'look', at: 2.7, x: 0.1, y: 0.8 }, { do: 'hop', at: 3.2, power: 0.6 },
    ];
  };

  const go = (i: number) => {
    if (i >= stops.length) {
      act([{ do: 'world', world: null }]);
      next();
      return;
    }
    setLanded(reduce);
    setLit(reduce ? meals : 0);
    setStop(i);
    tone(stops[i]!.color);
    act(script(i), true);
  };
  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });

  useEffect(() => {
    if (stop < 0) return;
    const { land, stay } = stops[stop]!;
    const timers = [setTimeout(() => latest.current(stop + 1), (reduce ? 2.6 : stay) * 1000)];
    if (!reduce) {
      timers.push(
        setTimeout(() => {
          setLanded(true);
          haptic.tap();
        }, land * 1000),
      );
      if (stop === 1) for (let n = 0; n < meals; n++) timers.push(setTimeout(() => setLit(n + 1), (0.8 + n * beat) * 1000));
    }
    return () => timers.forEach(clearTimeout);
    // Um relógio por parada, mesmo que a tela redesenhe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop]);

  // O nome de cada refeição entra no bloco quando ele pousa.
  useEffect(() => {
    const eaten = answers.routine.map((r) => MEALS.find((m) => m.value === r.kind)!);
    const { x: ox, y: oy } = origin.current ?? { x: 0, y: 0 };
    const text = `${Math.round(needs.proteinG / meals)} g`;
    tag(stop === 1 ? blocks(meals).slice(0, lit).flatMap(({ x, width }, n) => (eaten[n] ? [{ icon: eaten[n].icon, text, x: ox + px(x), y: oy + py(BLOCK_TOP + 40), width: width * scale }] : [])) : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, stop]);
  // Sair no meio, como no botão de voltar do Android, também leva as peças embora.
  useEffect(
    () => () => {
      tag([]);
      act([{ do: 'world', world: null }]);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const start = () => {
    if (origin.current || !root.current) return;
    frame.current?.measureLayout(root.current, (x, y) => {
      if (origin.current) return;
      origin.current = { x, y };
      latest.current(0);
    });
  };

  const now = stops[stop];
  const value = now && stop === 1 ? Math.round((needs.proteinG * lit) / meals) : now?.value;
  return (
    <Pressable
      style={styles.flex}
      onPress={() => stop >= 0 && go(stop + 1)}
      accessibilityRole="button"
      accessibilityLabel={now && `${now.name}: ${now.format(now.value)} ${now.unit} ${now.note}`}
      accessibilityHint="Toque para ver o próximo">
      <View ref={frame} style={styles.flex} onLayout={start} collapsable={false}>
        {now && landed && (
          <View key={stop} style={styles.fill} pointerEvents="none">
            <Reveal style={styles.head} pop>
              <Text style={[styles.name, { color: now.color }]} maxFontSizeMultiplier={1.1}>
                {now.name}
              </Text>
              <Text style={styles.number} maxFontSizeMultiplier={1} adjustsFontSizeToFit numberOfLines={1}>
                <CountUp to={value!} format={now.format} />
                <Text style={styles.numberUnit}> {now.unit}</Text>
              </Text>
              <Text style={styles.note} maxFontSizeMultiplier={1.1}>
                {now.note}
              </Text>
            </Reveal>
            {now.caption && (
              <Reveal index={8} style={[styles.caption, { top: py(stop === 0 && water > 10 ? CAPTION + 45 : CAPTION) - 6 }]}>
                <Text style={styles.captionText} maxFontSizeMultiplier={1.1}>
                  {now.caption}
                </Text>
              </Reveal>
            )}
            {stop === 4 && (
              <View style={[styles.legend, { top: py(1530) }]}>
                {[stops[1]!, stops[2]!, stops[3]!].map((m, n) => (
                  <Reveal key={m.name} index={n * 3 + 8} pop style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: [modalities.meal.color, colors.gold, modalities.free.color][n] }]} />
                    <Text style={styles.legendValue} maxFontSizeMultiplier={1.1}>{`${m.value} g`}</Text>
                    <Text style={styles.legendName} maxFontSizeMultiplier={1.1}>
                      {n === 2 ? 'Gorduras' : m.name}
                    </Text>
                  </Reveal>
                ))}
              </View>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  mathTitle: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  thinking: { fontFamily: fonts.handwriting, fontSize: 30 },
  pillBox: { position: 'absolute', width: 180, height: 40, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 38, borderRadius: 19, borderWidth: 1.5, paddingHorizontal: 14, justifyContent: 'center' },
  pillText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  head: { position: 'absolute', left: 16, right: 16, top: 0, alignItems: 'center' },
  name: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30 },
  number: { fontFamily: fonts.title, fontSize: 80, lineHeight: 92, color: colors.text, letterSpacing: -2 },
  numberUnit: { fontFamily: fonts.title, fontSize: 32, letterSpacing: 0 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 20, color: colors.textSecondary },
  caption: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  captionText: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  legend: { position: 'absolute', left: 16, right: 16, flexDirection: 'row' },
  legendItem: { flex: 1, alignItems: 'center' },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginBottom: 4 },
  legendValue: { fontFamily: fonts.title, fontSize: 22, color: colors.text },
  legendName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
}));
