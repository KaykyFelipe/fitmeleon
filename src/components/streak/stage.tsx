import { BlurMask, Canvas, Circle, Group, interpolateColors, LinearGradient, Oval, Path, RadialGradient, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { SHOW, useTheme, type WorkoutModality } from '@/theme';
import { fireShape } from './fire';
import { back, both, lerp, out, part, there } from './pace';
import { FLAME, HEART, RISE, SITTING, type Place } from './place';

/** As folhas do ícone do app, nas medidas de assets/images/icon.png. O apoio dele é o meio da borda de baixo. */
const LEFT = 'M325 292 A176 176 0 0 1 501 467 V608 A176 174 0 0 1 325 435 Z';
const RIGHT = 'M699 292 A176 176 0 0 0 523 467 V608 A176 174 0 0 0 699 435 Z';
const TAIL =
  'M404 434 C398 430 401 420 410 421 C424 424 421 445 402 446 C382 446 376 420 390 408 C410 390 450 398 455 434 C460 480 462 520 506 590';
const SMILE = 'M518 550 C580 554 628 530 663 490';
const BODY = 390;
const FOOT = { x: 512, y: 609 };
const EYE = { x: 620, y: 415 };
const MOUTH = { x: 648, y: 512 };

const FIRE = '#ff7a2e';
/** Metal em brasa: de uma cor para outra sem passar por marrom. */
const HOT = '#ffe7ad';
const WHITE_HOT = '#fffaf0';
const TONGUE = '#ff7d92';
const OUTER = ['#ffd35c', '#ff9d2e', '#ff5140'];
const INNER = ['#fff6d6', '#ffc247'];
/** Rachaduras na pele, do meio do rosto para fora, e quando cada uma começa a abrir. */
const CRACKS: [string, number][] = [
  ['M512 486 L474 452 L486 414 L444 380 L452 344 L420 308', 0],
  ['M524 476 L556 452 L546 412 L584 372 L574 338 L622 312', 90],
  ['M505 540 L468 522 L442 548 L404 520 L382 480 L336 462', 190],
  ['M526 530 L566 520 L590 544 L640 560 L668 520 L690 474', 260],
  ['M508 580 L486 566 L470 590 L440 578', 350],
];
/** Feixes de luz pelas frestas: direção, abertura e atraso. */
const BEAMS: [number, number, number][] = [[-96, 11, 0], [-28, 8, 70], [-150, 9, 130], [28, 12, 200], [162, 10, 240], [78, 8, 300], [-60, 6, 340], [118, 7, 380]];
const TURN = Math.PI / 180;

type Clock = SharedValue<number>;

/** Um pedaço do rastro da faísca. */
function Tail({ i, path, clock, color }: { i: number; path: (t: number) => { x: number; y: number }; clock: Clock; color: string }) {
  const c = useDerivedValue(() => path(clock.get() - i * 26));
  const opacity = useDerivedValue(() => (clock.get() < SHOW.bait ? (1 - i / 7) * 0.5 * part(clock.get(), 60, 200) : 0));
  return <Circle c={c} r={8 - i} color={color} opacity={opacity} />;
}

/** Faísca que salta da chama quando ela assenta. */
function Chip({ i, count, place, clock, color }: { i: number; count: number; place: Place; clock: Clock; color: string }) {
  const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.16;
  const far = place.flame * (0.85 + (i % 4) * 0.2);
  const x = place.width / 2;
  const y = place.flameTop + place.flameTall * 0.66;
  const k = useDerivedValue(() => part(clock.get(), SHOW.settle - 120, SHOW.settle + 640));
  const c = useDerivedValue(() => ({ x: x + Math.cos(angle) * far * out(k.get()), y: y + Math.sin(angle) * far * out(k.get()) + 34 * k.get() ** 2 }));
  const opacity = useDerivedValue(() => (k.get() > 0 ? 1 - k.get() ** 2 : 0));
  const r = useDerivedValue(() => (i % 2 ? 4.5 : 3) * (1 - k.get() * 0.5));
  return <Circle c={c} r={r} color={color} opacity={opacity} />;
}

/** Caco da pele velha, que voa quando ele estoura. */
function Shard({ i, at, size, clock, color }: { i: number; at: { x: number; y: number }; size: number; clock: Clock; color: string }) {
  const angle = i * 2.4 + 0.5;
  const start = size * (0.12 + ((i * 29) % 30) / 100);
  const far = size * (0.75 + ((i * 47) % 60) / 100);
  const r = size * (0.035 + ((i * 13) % 7) / 80);
  const path = [
    `M${-r} ${r * 0.7}L${r * 0.1} ${-r * 1.2}L${r * 0.9} ${r * 0.5}Z`,
    `M${-r * 1.2} ${-r * 0.2}L${-r * 0.1} ${-r * 0.7}L${r * 1.3} ${r * 0.1}L${-r * 0.2} ${r * 0.6}Z`,
    `M${-r * 0.8} ${-r * 0.9}L${r * 0.7} ${-r * 0.6}L${r} ${r * 0.8}L${-r * 0.4} ${r * 0.9}Z`,
    `M${-r * 0.5} ${-r * 1.3}L${r * 0.6} ${-r * 0.3}L${r * 0.2} ${r * 1.2}L${-r * 0.7} ${r * 0.2}Z`,
  ][i % 4];
  const k = useDerivedValue(() => part(clock.get(), SHOW.blaze, SHOW.blaze + 900));
  const transform = useDerivedValue(() => {
    const d = start + far * out(k.get());
    return [
      { translateX: at.x + Math.cos(angle) * d }, { translateY: at.y + Math.sin(angle) * d + size * 0.9 * k.get() ** 2 },
      { rotate: k.get() * (i % 2 ? 5 : -6) }, { scale: 1 - k.get() * 0.35 },
    ];
  });
  const opacity = useDerivedValue(() => (k.get() > 0 ? 1 - part(k.get(), 0.62, 1) : 0));
  return (
    <Group transform={transform} opacity={opacity}>
      <Path path={path} color={color} />
    </Group>
  );
}

/** Gota de fogo que se solta no estouro, dá a volta e entra na chama. */
function Drop({ i, unit, heart, clock }: { i: number; unit: number; heart: SharedValue<{ x: number; y: number; scale: number }>; clock: Clock }) {
  const angle = -Math.PI / 2 + (i - 2) * 0.72;
  const k = useDerivedValue(() => part(clock.get(), SHOW.form + 40 + i * 24, SHOW.settle - 170 + i * 30));
  const transform = useDerivedValue(() => {
    const far = Math.sin(k.get() * Math.PI) * unit * (62 + (i % 3) * 16);
    const turn = angle + k.get() * (i % 2 ? 1.5 : -1.5);
    const h = heart.get();
    return [{ translateX: h.x + Math.cos(turn) * far }, { translateY: h.y + Math.sin(turn) * far - unit * 10 * k.get() }, { rotate: turn + Math.PI / 2 }, { scaleX: 0.75 }, { scaleY: 1.35 }];
  });
  const r = useDerivedValue(() => unit * (7 + (i % 3) * 3) * (k.get() > 0 && k.get() < 1 ? 1 - k.get() * 0.45 : 0));
  const color = useDerivedValue(() => interpolateColors(k.get(), [0.35, 0.7], [WHITE_HOT, '#ffc75a']));
  return (
    <Group transform={transform}>
      <Circle cx={0} cy={0} r={r} color={color} />
    </Group>
  );
}

/** Feixe que sai por uma fresta. */
function Beam({ beam: [turn, open, late], at, reach, clock }: { beam: [number, number, number]; at: { x: number; y: number }; reach: number; clock: Clock }) {
  const path = useDerivedValue(() => {
    const k = back(part(clock.get(), SHOW.crack + late, SHOW.crack + late + 200)) * (1 + 0.05 * Math.sin(clock.get() / 34 + late));
    const far = reach * Math.max(0, k);
    const a = (turn - open * k) * TURN;
    const b = (turn + open * k) * TURN;
    return `M${at.x} ${at.y}L${at.x + Math.cos(a) * far} ${at.y + Math.sin(a) * far}L${at.x + Math.cos(b) * far} ${at.y + Math.sin(b) * far}Z`;
  });
  const opacity = useDerivedValue(() => (clock.get() < SHOW.full ? part(clock.get(), SHOW.crack + late, SHOW.crack + late + 90) : 0));
  return (
    <Path path={path} opacity={opacity}>
      <RadialGradient c={vec(at.x, at.y)} r={reach} colors={['#ffd98af2', '#ffb54a99', '#ff9d2e00']} />
    </Path>
  );
}

function Crack({ path, late, clock }: { path: string; late: number; clock: Clock }) {
  const end = useDerivedValue(() => out(part(clock.get(), SHOW.crack + late, SHOW.crack + late + 240)));
  const opacity = useDerivedValue(() => (end.get() > 0.01 ? 1 : 0));
  const line = { path, style: 'stroke', strokeJoin: 'miter', strokeCap: 'round', start: 0, end } as const;
  return (
    <Group opacity={opacity}>
      <Path {...line} strokeWidth={26} color="#ff9d2e" opacity={0.75}>
        <BlurMask blur={12} style="normal" />
      </Path>
      <Path {...line} strokeWidth={11} color={HOT} />
      <Path {...line} strokeWidth={5} color="#ffffff" />
    </Group>
  );
}

/** Brasa que sobe da chama enquanto a tela está aberta. */
function Ember({ i, place, air, clock }: { i: number; place: Place; air: Clock; clock: Clock }) {
  const x = place.width / 2 + place.flame * (((i * 37) % 80) / 100 - 0.4);
  const base = place.flameTop + place.flameTall * 0.55;
  const k = useDerivedValue(() => (air.get() + i * 0.29) % 1);
  const c = useDerivedValue(() => ({ x: x + Math.sin(k.get() * 6 + i * 2) * 7, y: base - k.get() * place.flameTall * 0.85 }));
  const opacity = useDerivedValue(() => part(clock.get(), SHOW.settle, SHOW.rolled) * Math.sin(k.get() * Math.PI) * 0.85);
  return <Circle c={c} r={1.6 + (i % 3) * 0.6} color={i % 2 ? '#ffd35c' : FIRE} opacity={opacity} />;
}

type Props = {
  clock: Clock;
  place: Place;
  /** Com `full`, a cena inteira. Sem isso, a chama nasce no lugar e o camaleão já chega sentado. */
  full: boolean;
  /** Tipo do treino que acendeu o dia. */
  modality: WorkoutModality | null;
  /** O camaleão acende o dia com a língua. */
  licks: boolean;
  /** Nenhuma semana seguida: a chama fica apagada. */
  out: boolean;
};

/** O que se desenha por cima da tela: a faísca, o camaleão, a língua, o fogo e a chama. Só imagem. */
export function Stage({ clock, place, full, modality, licks, out: cold }: Props) {
  const { colors, modalities, dark, lift } = useTheme();
  const reduce = useReduceMotion();
  const { width, height, hero, card, sit, ball } = place;
  const prey = modality ? modalities[modality].color : colors.action;
  const hidden = colors.glass;

  // O balanço da chama e as brasas não param enquanto a tela está aberta.
  const sway = useSharedValue(0.5);
  const air = useSharedValue(0);
  useEffect(() => {
    if (reduce || cold) return;
    sway.set(0);
    sway.set(withRepeat(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.sin) }), -1, true));
    air.set(withRepeat(withTiming(1, { duration: 3400, easing: Easing.linear }), -1));
  }, [air, cold, reduce, sway]);

  // ---- o camaleão no meio da tela e, depois do fogo, sentado no cartão
  const big = hero / BODY;
  const small = SITTING / BODY;
  const stand = { x: width / 2 - hero * 0.08, y: height * 0.5 + hero * 0.42 };
  const mouth = { x: stand.x + (MOUTH.x - FOOT.x) * big, y: stand.y + (MOUTH.y - FOOT.y) * big };
  const lips = { x: sit + (MOUTH.x - FOOT.x) * small, y: card + 1 + (MOUTH.y - FOOT.y) * small };
  const hover = { x: mouth.x + hero * 0.3, y: mouth.y - hero * 0.72 };

  const fly = (t: number) => {
    'worklet';
    const k = part(t, 80, SHOW.bait);
    const near = 1 - out(k);
    return { x: hover.x + (width * 0.62) * near + Math.sin(t / 90) * 4, y: hover.y - height * 0.2 * near + Math.sin(k * 10) * 58 * near + Math.cos(t / 120) * 5 };
  };

  const seated = useDerivedValue(() => !full || clock.get() >= SHOW.full);
  const belly = { x: stand.x, y: stand.y - 128 * big };
  const rise = useDerivedValue(() => {
    const t = clock.get();
    // O cartão para e ele ainda dá um pulinho com o embalo.
    return (1 - out(part(t, SHOW.card, SHOW.card + RISE))) * (height - card + 80) - 16 * Math.sin(part(t, SHOW.card + RISE - 130, SHOW.card + RISE + 130) * Math.PI);
  });
  const pose = useDerivedValue(() => {
    const t = clock.get();
    if (seated.get()) {
      const hop = licks ? there(part(t, SHOW.touch - 60, SHOW.touch + SHOW.lick * 2)) : 0;
      return [
        { translateX: sit }, { translateY: card + 1 + rise.get() },
        { scaleX: small * (1 + hop * 0.08) }, { scaleY: small * (1 - hop * 0.12) },
        { translateX: -FOOT.x }, { translateY: -FOOT.y },
      ];
    }
    const heat = part(t, SHOW.crack, SHOW.blaze);
    // Encolhe ao engolir e incha até não caber mais dentro da pele.
    const gulp = there(part(t, SHOW.gulp - 60, SHOW.gulp + 260));
    const swell = back(part(t, 0, 320)) * big * (1 + heat * 0.13);
    return [
      { translateX: stand.x + Math.sin(t / 11) * 6 * heat }, { translateY: stand.y },
      { scaleX: swell * (1 + gulp * 0.1) }, { scaleY: swell * (1 - gulp * 0.14) },
      { translateX: -FOOT.x }, { translateY: -FOOT.y },
    ];
  });
  const seen = useDerivedValue(() => (seated.get() ? part(clock.get(), SHOW.card, SHOW.card + 60) : clock.get() < SHOW.blaze ? 1 : 0));

  // A cor entra pela boca e desce pelo corpo.
  const flood = useDerivedValue(() => {
    const r = seated.get() ? 900 : Math.max(0.01, both(part(clock.get(), SHOW.gulp, SHOW.crack - 40)) * 430);
    return `M${MOUTH.x - r} ${MOUTH.y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  });
  const after = SHOW.touch + SHOW.lick;
  const skin = useDerivedValue(() => {
    const t = clock.get();
    if (!seated.get()) return prey;
    return licks ? interpolateColors(t, [after, after + 90, after + 260], [full ? FIRE : hidden, HOT, prey]) : prey;
  });
  const pupil = useDerivedValue(() => (seated.get() || clock.get() > SHOW.gulp + 70 ? skin.get() : hidden));

  // O olho segue a faísca, aperta quando esquenta e, sentado, olha para o dia que vai acender e depois para a chama.
  const gaze = useDerivedValue(() => {
    const t = clock.get();
    let x = -0.5;
    let y = -1;
    if (!seated.get()) {
      const p = t < SHOW.gulp ? fly(Math.min(t, SHOW.bait)) : mouth;
      x = p.x - (stand.x + (EYE.x - FOOT.x) * big);
      y = p.y - (stand.y + (EYE.y - FOOT.y) * big);
    } else if (licks && t < after + 260) {
      x = ball.x - sit;
      y = ball.y - card + 20;
    } else {
      x = width / 2 - sit;
      y = -place.flameTall;
    }
    const far = Math.hypot(x, y) || 1;
    return { x: EYE.x + (x / far) * 24, y: EYE.y + (y / far) * 24 };
  });
  const lid = useDerivedValue(() => {
    const t = clock.get();
    if (!seated.get()) return lerp(0.06, 1, part(t, 260, 420)) * lerp(1, 0.42, part(t, SHOW.crack + 120, SHOW.crack + 300));
    const blink = Math.max(there(part(t, after + 60, after + 260)), there(part(air.get(), 0.9, 0.96)));
    return 1 - blink * 0.94;
  });
  const eye = useDerivedValue(() => ({ x: EYE.x - 51, y: EYE.y - 51 * lid.get(), width: 102, height: 102 * lid.get() }));
  const dot = useDerivedValue(() => 24 * Math.min(1, lid.get() * 1.4));

  const seam = useDerivedValue(() =>
    seated.get() ? colors.background : interpolateColors(clock.get(), [SHOW.crack + 260, SHOW.blaze - 80], [colors.background, HOT]),
  );
  // Só entre a primeira rachadura e o estouro: ao repetir, elas não podem piscar inteiras no primeiro quadro.
  const cracked = useDerivedValue(() => (clock.get() >= SHOW.crack && clock.get() < SHOW.blaze ? 1 : 0));

  // ---- a faísca e a língua
  const bait = useDerivedValue(() => {
    const t = clock.get();
    if (t <= SHOW.bait + SHOW.lick) return fly(Math.min(t, SHOW.bait));
    const k = part(t, SHOW.bait + SHOW.lick, SHOW.bait + SHOW.lick * 2);
    const from = fly(SHOW.bait);
    return { x: lerp(from.x, mouth.x, k), y: lerp(from.y, mouth.y, k) };
  });
  const alive = useDerivedValue(() => (full && clock.get() < SHOW.bait + SHOW.lick * 2 ? part(clock.get(), 60, 180) : 0));
  const reach = useDerivedValue(() => {
    const t = clock.get();
    return seated.get() ? (licks ? there(part(t, SHOW.touch, SHOW.touch + SHOW.lick * 2)) : 0) : there(part(t, SHOW.bait, SHOW.bait + SHOW.lick * 2));
  });
  const tongue = useDerivedValue(() => {
    const k = reach.get();
    const from = seated.get() ? lips : mouth;
    const to = seated.get() ? ball : fly(SHOW.bait);
    const x = lerp(from.x, to.x, k);
    const y = lerp(from.y, to.y, k);
    return `M${from.x} ${from.y}Q${(from.x + x) / 2 + (seated.get() ? 12 : 26) * k} ${(from.y + y) / 2 + (seated.get() ? -8 : 18) * k} ${x} ${y}`;
  });
  const tip = useDerivedValue(() => {
    const from = seated.get() ? lips : mouth;
    const to = seated.get() ? ball : fly(SHOW.bait);
    return { x: lerp(from.x, to.x, reach.get()), y: lerp(from.y, to.y, reach.get()) };
  });
  const licking = useDerivedValue(() => (reach.get() > 0.02 ? 1 : 0));
  const thick = useDerivedValue(() => (seated.get() ? 5 : hero * 0.05));
  const knob = useDerivedValue(() => (seated.get() ? 5.5 : hero * 0.055));

  // ---- o fogo: estoura no meio da tela, se junta até tomar forma e vai para o lugar da chama
  const unit = place.flame / FLAME.width;
  const cover = Math.hypot(width, height) * 0.62;
  const rest = { x: width / 2, y: place.flameTop + (HEART.y - 4) * unit };
  const forming = useDerivedValue(() => {
    const t = clock.get();
    return full ? part(t, SHOW.form, SHOW.settle) : lerp(0.44, 1, part(t, SHOW.short, SHOW.settle));
  });
  const shape = useDerivedValue(() => fireShape(cold ? 1 : forming.get(), cold || reduce ? 0 : air.get() * 3400 + (clock.get() < SHOW.end ? clock.get() : SHOW.end)));
  const heart = useDerivedValue(() => {
    const t = clock.get();
    if (!full) return { x: rest.x, y: rest.y, scale: unit * out(part(t, SHOW.short, SHOW.short + 240)) };
    const k = both(part(t, SHOW.form + 300, SHOW.settle));
    const grow = back(part(t, SHOW.form - 40, SHOW.form + 200));
    return { x: lerp(belly.x, rest.x, k), y: lerp(belly.y, rest.y, k), scale: Math.max(0, grow) * lerp(unit * 1.55, unit, k) };
  });
  const fire = useDerivedValue(() => {
    const t = clock.get();
    const { x, y, scale } = heart.get();
    const calm = part(t, SHOW.settle, SHOW.rolled);
    // Um sopro quando ela assenta, outro quando o número para e outro quando o dia acende.
    const late = Math.max(0, t - SHOW.settle);
    const land = t > SHOW.settle ? 0.09 * Math.exp(-late / 130) * Math.sin(late / 48) : 0;
    const puff = land + 0.07 * there(part(t, SHOW.rolled - 60, SHOW.rolled + 260)) + (licks ? 0.05 * there(part(t, after, after + 300)) : 0);
    return [
      { translateX: x }, { translateY: y }, { rotate: (sway.get() - 0.5) * 3 * calm * TURN },
      { scaleX: scale * (1 + puff * 0.5) }, { scaleY: scale * (1 + puff + sway.get() * 0.03 * calm) },
      { translateX: -HEART.x }, { translateY: -HEART.y },
    ];
  });
  // Nasce branco de tão quente e esfria enquanto toma forma. O miolo claro aparece por último.
  const paint = useDerivedValue(() =>
    cold ? [hidden, hidden, hidden] : OUTER.map((final) => interpolateColors(forming.get(), [0.48, 0.58, 0.7], [WHITE_HOT, '#ffdf86', final])),
  );
  const core = useDerivedValue(() => {
    const k = Math.max(0, back(part(forming.get(), 0.7, 1)));
    return [{ translateX: HEART.x }, { translateY: 112 }, { scale: k }, { translateX: -HEART.x }, { translateY: -112 }];
  });
  const wall = useDerivedValue(() => {
    const t = clock.get();
    if (!full || t < SHOW.blaze) return 0;
    return cover * 1.25 * out(part(t, SHOW.blaze, SHOW.full)) * (1 - both(part(t, SHOW.drain, SHOW.drained)));
  });
  // Laranja forte enquanto o fogo está branco; clareia quando ele pega cor, para a chama nunca se perder no fundo.
  const heat = useDerivedValue(() => {
    const pale = [SHOW.drain - 130, SHOW.drain + 90];
    const t = clock.get();
    return [interpolateColors(t, pale, ['#ffb23e', '#fff1c9']), interpolateColors(t, pale, ['#ff8a2a', '#ffd27a']), interpolateColors(t, pale, ['#f2531f', '#ff9d2e'])];
  });
  const middle = useDerivedValue(() => ({ x: heart.get().x, y: heart.get().y }));
  const glow = useDerivedValue(() => part(clock.get(), SHOW.settle - 160, SHOW.settle + 240) * (0.86 + sway.get() * 0.14));
  const paints = [modalities.run.color, modalities.gym.color, modalities.crossfit.color, modalities.home.color, '#ffd35c', FIRE];

  return (
    <Canvas style={styles.canvas} pointerEvents="none" aria-hidden>
      {!cold && (
        <Group opacity={glow}>
          <Circle cx={rest.x} cy={rest.y - 6 * unit} r={place.flame * 1.25}>
            <RadialGradient c={vec(rest.x, rest.y - 6 * unit)} r={place.flame * 1.25} colors={[dark ? '#ff7a2e7a' : '#ff9d2e66', '#ff7a2e00']} />
          </Circle>
        </Group>
      )}

      {full && [5, 4, 3, 2, 1].map((i) => <Tail key={i} i={i} path={fly} clock={clock} color={prey} />)}
      {full && (
        <Group opacity={alive}>
          <Circle c={bait} r={17} color={prey} opacity={0.55}>
            <BlurMask blur={13} style="normal" />
          </Circle>
          <Circle c={bait} r={9} color={prey} />
          <Circle c={bait} r={4} color="#ffffff" opacity={0.9} />
        </Group>
      )}

      {full && BEAMS.map((beam) => <Beam key={beam[0]} beam={beam} at={belly} reach={Math.max(width, height) * 0.55} clock={clock} />)}

      <Group transform={pose} opacity={seen}>
        <Path path={LEFT} color={hidden} />
        <Path path={RIGHT} color={hidden} />
        <Group clip={flood}>
          <Path path={LEFT} color={skin} />
          <Path path={RIGHT} color={skin} />
        </Group>
        <Path path={TAIL} style="stroke" strokeWidth={18} strokeCap="round" color={seam} />
        <Path path={SMILE} style="stroke" strokeWidth={18} strokeCap="round" color={seam} />
        <Oval rect={eye} color={colors.background} />
        <Circle c={gaze} r={dot} color={pupil} />
        {full && (
          <Group clip={LEFT + RIGHT} opacity={cracked}>
            {CRACKS.map(([path, late]) => <Crack key={late} path={path} late={late} clock={clock} />)}
          </Group>
        )}
      </Group>

      <Group opacity={licking}>
        <Path path={tongue} style="stroke" strokeWidth={thick} strokeCap="round" color={TONGUE} />
        <Circle c={tip} r={knob} color={TONGUE} />
      </Group>

      {full && (
        <Circle c={middle} r={wall}>
          <RadialGradient c={middle} r={cover} colors={heat} />
        </Circle>
      )}
      {full && Array.from({ length: 16 }, (_, i) => <Shard key={i} i={i} at={belly} size={hero} clock={clock} color={i % 3 ? prey : lift(prey, 0.35)} />)}
      {!cold && !reduce && Array.from({ length: 18 }, (_, i) => <Chip key={i} i={i} count={18} place={place} clock={clock} color={paints[i % paints.length]} />)}
      {full && [0, 1, 2, 3, 4].map((i) => <Drop key={i} i={i} unit={unit} heart={heart} clock={clock} />)}
      <Group transform={fire}>
        <Path path={shape}>
          <LinearGradient start={vec(50, 4)} end={vec(50, 116)} colors={paint} />
        </Path>
        <Group transform={core}>
          <Path path={FLAME.inner}>
            <LinearGradient start={vec(50, 58)} end={vec(50, 112)} colors={cold ? [colors.card, colors.card] : INNER} />
          </Path>
        </Group>
      </Group>
      {!cold && !reduce && [0, 1, 2, 3, 4, 5].map((i) => <Ember key={i} i={i} place={place} air={air} clock={clock} />)}
    </Canvas>
  );
}

const styles = StyleSheet.create({ canvas: StyleSheet.absoluteFill });
