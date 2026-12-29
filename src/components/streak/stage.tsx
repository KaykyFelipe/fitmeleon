import { BlurMask, Canvas, Circle, Group, interpolateColors, LinearGradient, Oval, Path, RadialGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { SHOW, useTheme } from '@/theme';
import { fireShape } from './fire';
import { flight } from './coin';
import { back, both, lerp, out, part, shake, there } from './pace';
import { FLAME, HEART, type Place } from './place';
import type { DayCell } from '@/profile/stats';
import { toneOf } from '@/workouts/more-sports';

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

/** A brasa que salta de lado da chama, sobe um pouco e cai no dia que acende, com um rastro que se apaga. */
function Spit({ i, from, top, to, clock }: { i: number; from: { x: number; y: number }; top: { x: number; y: number }; to: { x: number; y: number }; clock: Clock }) {
  const k = useDerivedValue(() => part(clock.get() - i * 20, SHOW.ember, SHOW.touch));
  const c = useDerivedValue(() => {
    const t = k.get() ** 1.2;
    const u = 1 - t;
    return { x: u * u * from.x + 2 * u * t * top.x + t * t * to.x, y: u * u * from.y + 2 * u * t * top.y + t * t * to.y };
  });
  const opacity = useDerivedValue(() => (k.get() > 0 && k.get() < 1 ? 1 - i / 7 : 0));
  return (
    <Group opacity={opacity}>
      {i === 0 && (
        <Circle c={c} r={15} color="#ff9d2e" opacity={0.6}>
          <BlurMask blur={11} style="normal" />
        </Circle>
      )}
      <Circle c={c} r={8 - i} color={i === 0 ? '#ffc247' : FIRE} />
      {i === 0 && <Circle c={c} r={3.6} color="#fff6d6" />}
    </Group>
  );
}

/** Fagulha que a ficha deixa para trás enquanto sobe em brasa. */
function Drip({ i, at, size, clock }: { i: number; at: { x: number; y: number }; size: number; clock: Clock }) {
  const born = SHOW.leap + 30 + i * 42;
  const side = i % 2 ? 1 : -1;
  const k = useDerivedValue(() => part(clock.get(), born, born + 420));
  const c = useDerivedValue(() => ({ x: at.x + side * size * (0.2 + 0.12 * i + 0.5 * k.get()), y: at.y - flight(born, size).up - size * 0.3 * k.get() + size * 2 * k.get() ** 2 }));
  const r = useDerivedValue(() => (k.get() > 0 && k.get() < 1 ? 2.8 * (1 - k.get()) : 0));
  return <Circle c={c} r={r} color={i % 2 ? '#ffd35c' : FIRE} />;
}

/** Lasca que voa do lugar onde a ficha bateu: um risco que gira, sobe e cai. */
function Splinter({ i, count, at, size, clock, color }: { i: number; count: number; at: { x: number; y: number }; size: number; clock: Clock; color: string }) {
  // Quase tudo sai para os lados e para cima, como em um respingo.
  const angle = -Math.PI * (0.04 + (0.92 * i) / (count - 1)) + ((i * 37) % 10) / 60;
  const far = size * (1.5 + ((i * 53) % 10) / 8);
  const long = 3 + (i % 3) * 2;
  const k = useDerivedValue(() => part(clock.get(), SHOW.land, SHOW.land + 620 + (i % 4) * 90));
  const transform = useDerivedValue(() => {
    const d = size * 0.75 + far * out(k.get());
    return [
      { translateX: at.x + Math.cos(angle) * d }, { translateY: at.y + Math.sin(angle) * d * 0.95 + size * 1.7 * k.get() ** 2 },
      { rotate: angle + k.get() * (i % 2 ? 5 : -5) }, { scale: 1 - 0.6 * k.get() ** 2 },
    ];
  });
  const opacity = useDerivedValue(() => (k.get() > 0 ? 1 - part(k.get(), 0.6, 1) : 0));
  return (
    <Group transform={transform} opacity={opacity}>
      {i % 3 === 0 ? <Circle cx={0} cy={0} r={3} color={color} /> : <RoundedRect x={-long} y={-1.8} width={long * 2} height={3.6} r={1.8} color={color} />}
    </Group>
  );
}

/** O clarão e a onda do baque. O meio fica vazado, para não lavar a ficha. */
function Impact({ at, size, clock, color }: { at: { x: number; y: number }; size: number; clock: Clock; color: string }) {
  const flash = useDerivedValue(() => (clock.get() >= SHOW.land ? (1 - part(clock.get(), SHOW.land, SHOW.land + 320)) ** 2 * 0.9 : 0));
  const k = useDerivedValue(() => out(part(clock.get(), SHOW.land, SHOW.land + 520)));
  const r = useDerivedValue(() => size * (0.5 + 1.5 * k.get()));
  const thick = useDerivedValue(() => 6 * (1 - k.get()));
  const seen = useDerivedValue(() => (k.get() > 0 && k.get() < 1 ? 1 - k.get() * 0.4 : 0));
  // O calor do buraco enquanto a ficha é forjada.
  const heat = useDerivedValue(() => part(clock.get(), SHOW.touch, SHOW.touch + 90) * (1 - part(clock.get(), SHOW.leap + 60, SHOW.land - 200)) * 0.9);
  return (
    <>
      <Circle c={at} r={size * 1.5} opacity={heat}>
        <RadialGradient c={vec(at.x, at.y)} r={size * 1.5} colors={['#ff9d2e00', '#ff9d2e00', '#ff9d2ecc', '#ff7a2e00']} positions={[0, 0.32, 0.36, 1]} />
      </Circle>
      <Circle c={at} r={size * 2.4} opacity={flash}>
        <RadialGradient c={vec(at.x, at.y)} r={size * 2.4} colors={['#ffc75a00', '#ffc75a00', '#ffc75ae6', '#ff9d2e00']} positions={[0, 0.2, 0.25, 1]} />
      </Circle>
      <Circle c={at} r={r} style="stroke" strokeWidth={thick} color={color} opacity={seen} />
    </>
  );
}

type Props = {
  clock: Clock;
  place: Place;
  /** Com `full`, a cena inteira. Sem isso, a chama nasce já no lugar. */
  full: boolean;
  /** O dia que o treino acendeu. */
  day: DayCell | null;
  /** Uma brasa da chama acende o dia. */
  lights: boolean;
  /** Nenhum dia seguido: a chama fica apagada. */
  out: boolean;
};

/** O que se desenha por cima da tela: a faísca, o camaleão, o fogo, a chama e a brasa. Só imagem. */
export function Stage({ clock, place, full, day, lights, out: cold }: Props) {
  const theme = useTheme();
  const { colors, dark, lift } = theme;
  const reduce = useReduceMotion();
  const { width, height, hero, ball } = place;
  const prey = day?.modality ? toneOf({ modality: day.modality, sport: day.sport }, theme) : colors.action;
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

  // ---- o camaleão no meio da tela, até o fogo sair de dentro dele
  const big = hero / BODY;
  const stand = { x: width / 2 - hero * 0.08, y: height * 0.5 + hero * 0.42 };
  const mouth = { x: stand.x + (MOUTH.x - FOOT.x) * big, y: stand.y + (MOUTH.y - FOOT.y) * big };
  const hover = { x: mouth.x + hero * 0.3, y: mouth.y - hero * 0.72 };

  const fly = (t: number) => {
    'worklet';
    const k = part(t, 80, SHOW.bait);
    const near = 1 - out(k);
    return { x: hover.x + (width * 0.62) * near + Math.sin(t / 90) * 4, y: hover.y - height * 0.2 * near + Math.sin(k * 10) * 58 * near + Math.cos(t / 120) * 5 };
  };

  const belly = { x: stand.x, y: stand.y - 128 * big };
  const pose = useDerivedValue(() => {
    const t = clock.get();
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
  const seen = useDerivedValue(() => (clock.get() < SHOW.blaze ? 1 : 0));

  // A cor entra pela boca e desce pelo corpo.
  const flood = useDerivedValue(() => {
    const r = Math.max(0.01, both(part(clock.get(), SHOW.gulp, SHOW.crack - 40)) * 430);
    return `M${MOUTH.x - r} ${MOUTH.y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  });
  const pupil = useDerivedValue(() => (clock.get() > SHOW.gulp + 70 ? prey : hidden));

  // O olho segue a faísca e aperta quando esquenta.
  const gaze = useDerivedValue(() => {
    const t = clock.get();
    const p = t < SHOW.gulp ? fly(Math.min(t, SHOW.bait)) : mouth;
    const x = p.x - (stand.x + (EYE.x - FOOT.x) * big);
    const y = p.y - (stand.y + (EYE.y - FOOT.y) * big);
    const far = Math.hypot(x, y) || 1;
    return { x: EYE.x + (x / far) * 24, y: EYE.y + (y / far) * 24 };
  });
  const lid = useDerivedValue(() => lerp(0.06, 1, part(clock.get(), 260, 420)) * lerp(1, 0.42, part(clock.get(), SHOW.crack + 120, SHOW.crack + 300)));
  const eye = useDerivedValue(() => ({ x: EYE.x - 51, y: EYE.y - 51 * lid.get(), width: 102, height: 102 * lid.get() }));
  const dot = useDerivedValue(() => 24 * Math.min(1, lid.get() * 1.4));

  const seam = useDerivedValue(() => interpolateColors(clock.get(), [SHOW.crack + 260, SHOW.blaze - 80], [colors.background, HOT]));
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
  const reach = useDerivedValue(() => there(part(clock.get(), SHOW.bait, SHOW.bait + SHOW.lick * 2)));
  const tip = useDerivedValue(() => {
    const to = fly(SHOW.bait);
    return { x: lerp(mouth.x, to.x, reach.get()), y: lerp(mouth.y, to.y, reach.get()) };
  });
  const tongue = useDerivedValue(() => {
    const k = reach.get();
    const { x, y } = tip.get();
    return `M${mouth.x} ${mouth.y}Q${(mouth.x + x) / 2 + 26 * k} ${(mouth.y + y) / 2 + 18 * k} ${x} ${y}`;
  });
  const licking = useDerivedValue(() => (reach.get() > 0.02 ? 1 : 0));

  // ---- o fogo: estoura no meio da tela, se junta até tomar forma e vai para o lugar da chama
  const unit = place.flame / FLAME.width;
  const cover = Math.hypot(width, height) * 0.62;
  /** A brasa sai pelo lado do dia que ela vai acender. */
  const spit = (x: number, y: number) => ({ x: width / 2 + (ball.x < width / 2 ? -1 : 1) * place.flame * x, y: place.flameTop + place.flameTall * y });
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
    // Um sopro quando ela assenta, outro quando o número para, outro quando a brasa salta e o último com o baque da ficha.
    const late = Math.max(0, t - SHOW.settle);
    const land = t > SHOW.settle ? 0.09 * Math.exp(-late / 130) * Math.sin(late / 48) : 0;
    const puff = land + 0.07 * there(part(t, SHOW.rolled - 60, SHOW.rolled + 260)) + (lights ? 0.08 * there(part(t, SHOW.ember - 90, SHOW.ember + 210)) + 0.1 * shake(t - SHOW.land, 170, 60) : 0);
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
  const paints = [theme.modalities.run.color, theme.modalities.gym.color, theme.modalities.crossfit.color, theme.modalities.home.color, '#ffd35c', FIRE];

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

      {full && (
        <>
          <Group transform={pose} opacity={seen}>
            <Path path={LEFT} color={hidden} />
            <Path path={RIGHT} color={hidden} />
            <Group clip={flood}>
              <Path path={LEFT} color={prey} />
              <Path path={RIGHT} color={prey} />
            </Group>
            <Path path={TAIL} style="stroke" strokeWidth={18} strokeCap="round" color={seam} />
            <Path path={SMILE} style="stroke" strokeWidth={18} strokeCap="round" color={seam} />
            <Oval rect={eye} color={colors.background} />
            <Circle c={gaze} r={dot} color={pupil} />
            <Group clip={LEFT + RIGHT} opacity={cracked}>
              {CRACKS.map(([path, late]) => <Crack key={late} path={path} late={late} clock={clock} />)}
            </Group>
          </Group>

          <Group opacity={licking}>
            <Path path={tongue} style="stroke" strokeWidth={hero * 0.05} strokeCap="round" color={TONGUE} />
            <Circle c={tip} r={hero * 0.055} color={TONGUE} />
          </Group>
        </>
      )}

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
      {lights && !reduce && [4, 3, 2, 1, 0].map((i) => <Spit key={i} i={i} from={spit(0.3, 0.42)} top={spit(1.05, 0.02)} to={ball} clock={clock} />)}
      {lights && !reduce && (
        <>
          <Impact at={ball} size={ball.size} clock={clock} color={lift(prey, 0.2)} />
          {[0, 1, 2, 3, 4, 5].map((i) => <Drip key={i} i={i} at={ball} size={ball.size} clock={clock} />)}
          {Array.from({ length: 18 }, (_, i) => <Splinter key={i} i={i} count={18} at={ball} size={ball.size} clock={clock} color={paints[i % paints.length]} />)}
        </>
      )}
      {!cold && !reduce && [0, 1, 2, 3, 4, 5].map((i) => <Ember key={i} i={i} place={place} air={air} clock={clock} />)}
    </Canvas>
  );
}

const styles = StyleSheet.create({ canvas: StyleSheet.absoluteFill });
