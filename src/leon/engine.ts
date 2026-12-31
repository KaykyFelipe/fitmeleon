/**
 * O motor do Leon: cada parte do corpo é uma mola, e o roteiro só diz aonde ela quer ir (docs/especificacao.md, seção 5).
 * Lógica pura, sem desenho: quem desenha é draw.ts. Roda na linha das animações, então toda função daqui é `worklet`.
 *
 * As medidas do corpo estão em "unidades do Leon": ele tem 126 de altura, com os pés no 63.
 */
import { FEATURES, OUTLINES, TAIL_CHAIN, type Form } from './shapes.ts';
import { LEAVE, newWorld, type World, type WorldSetup } from './world-state.ts';

export const TALL = 126;
export const FEET = 63;
const HZ = 120;

/** Cada mola: onde começa, a força e o freio. */
const SPRINGS = {
  squash: [0, 320, 13], shiftX: [0, 170, 14], shiftY: [0, 240, 15], tilt: [0, 130, 12], yaw: [0.3, 170, 20], pitch: [-0.3, 170, 20], eye: [1, 320, 20], open: [1, 1100, 54],
  smile: [0, 420, 28], curve: [1, 900, 60], squeeze: [0, 480, 30], mouth: [0, 260, 20], jaw: [0, 320, 22], crest: [0, 260, 11], side: [1, 190, 21],
  tail: [0, 130, 9.5], curlIn: [1, 170, 12], curlOut: [1, 170, 12], tailSize: [1, 170, 16], wag: [0, 120, 18], tailX: [-58.5, 230, 18], tailY: [-0.8, 230, 18],
  legs: [1, 260, 20], walk: [0, 160, 22], jog: [0, 90, 18], ribbons: [0, 110, 18], leaf: [0, 240, 13], dial: [0, 170, 18], core: [0, 150, 16], eyeX: [31, 230, 18], eyeY: [-9, 230, 18],
  eyeSize: [1, 230, 18], edge: [12.2, 200, 20],
} as const;
export type Spring = keyof typeof SPRINGS;
const NAMES = Object.keys(SPRINGS) as Spring[];
const TUNING = NAMES.map((n) => SPRINGS[n]);
export const AT = Object.fromEntries(NAMES.map((n, i) => [n, i])) as Record<Spring, number>;

export type Face = 'calm' | 'wide' | 'wow' | 'focus' | 'happy' | 'sleepy' | 'tight';
type Look = Partial<Record<Spring, number>>;
const FACES: Record<Face, Look> = {
  calm: {}, wide: { eye: 1.32, crest: 0.6 }, wow: { eye: 1.42, crest: 1 }, focus: { eye: 0.88, open: 0.62, crest: -0.3 }, happy: { smile: 1, curve: 1, crest: 0.5, mouth: 1 },
  sleepy: { smile: 1, curve: -1, crest: -0.3, mouth: 0.35 }, tight: { squeeze: 1, crest: -0.4, mouth: -0.8 },
};

/** Lugar na tela: `x` no meio do corpo, `y` onde os pés tocam e a altura dele, em pontos. */
export type Place = { x: number; y: number; size: number };

/** Um passo do roteiro. `at` é em segundos, a partir de quando o roteiro é entregue. */
export type Cue = { at?: number } & (
  | { do: 'set' | 'kick'; to: Look }
  | { do: 'face'; face: Face }
  /** Para onde olha: de -1 a 1 em cada eixo, a partir do lado em que ele está. */
  | { do: 'look'; x: number; y: number }
  /** Olha para um ponto da tela, e vira se ele estiver nas costas. */
  | { do: 'watch'; x: number; y: number }
  | { do: 'side'; side: 1 | -1 }
  | { do: 'put'; to: Place }
  | { do: 'jump'; to: Place; time?: number; high?: number; spin?: boolean; weight?: number; keep?: boolean }
  | { do: 'glide' | 'walk'; to: Place; time: number }
  | { do: 'form'; form: Form; face?: Face }
  /** Muda de cor, da cabeça ao rabo. `null` volta às cores do Fitmeleon. */
  | { do: 'paint'; color: string | null; drops?: boolean }
  | { do: 'lick'; x: number; y: number; hold?: number }
  | { do: 'hop'; power?: number }
  /** Abre o olho do jeito do rosto atual. */
  | { do: 'open' }
  | { do: 'spin'; time: number; way?: 1 | -1 }
  | { do: 'world'; world: WorldSetup | null }
  | { do: 'stop'; stop: number }
  | { do: 'land'; piece: number }
);

export const LICK = { out: 0.1, hold: 0.05, back: 0.17 };

type Trip = { start: number; time: number; from: Place; to: Place; high: number; walk: boolean };

export type Leon = {
  t: number;
  /** Sobra de tempo que ainda não virou passo do motor. */
  spare: number;
  v: number[];
  speed: number[];
  aim: number[];
  points: number[];
  pointSpeed: number[];
  form: Form;
  morphing: boolean;
  /** Posição dos pés e altura. Sem lugar, ele não aparece. */
  place: Place;
  shown: boolean;
  trip: Trip | null;
  /** Fase das passadas. Anda com ele e, com `jog`, também parado no lugar. */
  stride: number;
  spin: { start: number; time: number; way: number } | null;
  face: Face;
  look: { x: number; y: number; point: boolean };
  gaze: { x: number; y: number };
  paint: { color: string | null; before: string | null; start: number; drops: boolean };
  lick: { start: number; x: number; y: number; hold: number } | null;
  /** O que a raiz do rabo fez nos últimos instantes: cada elo repete um pouco depois. */
  trail: number[][];
  queue: { at: number; cue: Cue }[];
  seed: number;
  nextBlink: number;
  nextGaze: number;
  world: World | null;
};

export function newLeon(seed = 7): Leon {
  'worklet';
  const start = TUNING.map((s) => s[0]);
  return {
    t: 0, spare: 0, v: [...start], speed: start.map(() => 0), aim: [...start], points: [...OUTLINES.chameleon], pointSpeed: OUTLINES.chameleon.map(() => 0), form: 'chameleon', morphing: false,
    place: { x: 0, y: 0, size: 0 }, shown: false, trip: null, stride: 0, spin: null, face: 'calm', look: { x: 0.3, y: -0.2, point: false }, gaze: { x: 0, y: 0 },
    paint: { color: null, before: null, start: -9, drops: false }, lick: null, trail: TAIL_CHAIN.turns.map(() => [0, 1, 1, 0]), queue: [], seed, nextBlink: 1.6, nextGaze: 1.2, world: null,
  };
}

function random(l: Leon): number {
  'worklet';
  l.seed = (l.seed * 16807) % 2147483647;
  return l.seed / 2147483647;
}

export const clamp01 = (x: number) => {
  'worklet';
  return x < 0 ? 0 : x > 1 ? 1 : x;
};
export const smooth = (x: number) => {
  'worklet';
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
export const mix = (a: number, b: number, k: number) => {
  'worklet';
  return a + (b - a) * k;
};

function aim(l: Leon, to: Look) {
  'worklet';
  for (const k in to) l.aim[AT[k as Spring]] = to[k as Spring]!;
}
function kick(l: Leon, to: Look) {
  'worklet';
  for (const k in to) l.speed[AT[k as Spring]] += to[k as Spring]!;
}
function reopen(l: Leon) {
  'worklet';
  const f = FACES[l.face];
  l.aim[AT.open] = f.smile || f.squeeze ? 0 : (f.open ?? 1);
}
function wear(l: Leon, face: Face) {
  'worklet';
  l.face = face;
  const { open: _, ...f } = FACES[face];
  aim(l, { smile: 0, squeeze: 0, jaw: 0, eye: 1, crest: 0, mouth: 0, ...f });
  if (f.curve) l.v[AT.curve] = f.curve;
  reopen(l);
}
function face(l: Leon, side: number) {
  'worklet';
  if (l.aim[AT.side] === side) return;
  aim(l, { side });
  kick(l, { shiftY: -90, tail: 260 });
}

const sorted = (a: { at: number }, b: { at: number }) => {
  'worklet';
  return a.at - b.at;
};

function act(l: Leon, cue: Cue) {
  'worklet';
  if (cue.do === 'set') aim(l, cue.to);
  else if (cue.do === 'kick') kick(l, cue.to);
  else if (cue.do === 'face') wear(l, cue.face);
  else if (cue.do === 'look') l.look = { x: cue.x, y: cue.y, point: false };
  else if (cue.do === 'watch') l.look = { x: cue.x, y: cue.y, point: true };
  else if (cue.do === 'open') reopen(l);
  else if (cue.do === 'side') face(l, cue.side);
  else if (cue.do === 'put') {
    l.place = { ...cue.to };
    l.trip = null;
    l.shown = true;
  } else if (cue.do === 'jump') {
    // Sem lugar ainda, ele chega de fora, por cima.
    if (!l.shown) l.place = { x: cue.to.x, y: -cue.to.size, size: cue.to.size };
    l.shown = true;
    if (Math.abs(cue.to.x - l.place.x) > 40 && !cue.keep) face(l, cue.to.x > l.place.x ? 1 : -1);
    const time = cue.time ?? 0.6;
    l.trip = { start: l.t, time, from: { ...l.place }, to: cue.to, high: cue.high ?? cue.to.size, walk: false };
    aim(l, { squash: 0.13 });
    kick(l, { squash: 3 });
    if (cue.spin) l.spin = { start: l.t + time * 0.12, time: time * 0.8, way: 1 };
    const weight = cue.weight ?? 1;
    l.queue.push({ at: l.t + time, cue: { do: 'set', to: { squash: 0 } } }, { at: l.t + time, cue: { do: 'kick', to: { squash: -4.4 * weight, tail: -420, crest: 6 } } });
    l.queue.sort(sorted);
  } else if (cue.do === 'glide' || cue.do === 'walk') {
    if (!l.shown) l.place = { ...cue.to };
    l.shown = true;
    const walk = cue.do === 'walk';
    if (walk && Math.abs(cue.to.x - l.place.x) > 4) face(l, cue.to.x > l.place.x ? 1 : -1);
    l.trip = { start: l.t, time: cue.time, from: { ...l.place }, to: cue.to, high: 0, walk };
    aim(l, { walk: walk ? 1 : 0 });
  } else if (cue.do === 'form') {
    const { eye, tail } = FEATURES[cue.form];
    const animal = cue.form === 'chameleon';
    l.form = cue.form;
    l.morphing = true;
    aim(l, {
      squash: 0, eyeX: eye[0], eyeY: eye[1], eyeSize: eye[2], tailX: tail[0], tailY: tail[1], legs: animal ? 1 : 0, edge: animal ? 12.2 : 5, tailSize: animal ? 1 : 0.8,
      leaf: cue.form === 'apple' ? 1 : 0, dial: cue.form === 'timer' ? 1 : 0, core: cue.form === 'flame' ? 1 : 0,
    });
    kick(l, { squash: 3.4, shiftY: -130, tail: 200 });
    if (cue.face) wear(l, cue.face);
    else reopen(l);
  } else if (cue.do === 'paint') {
    if (cue.color === l.paint.color) return;
    l.paint = { color: cue.color, before: l.paint.color, start: l.t, drops: cue.drops ?? true };
    kick(l, { squash: -1.4 });
  } else if (cue.do === 'lick') {
    const hold = cue.hold ?? LICK.hold;
    l.lick = { start: l.t, x: cue.x, y: cue.y, hold };
    aim(l, { squash: 0.05, jaw: 1 });
    kick(l, { shiftX: -160 });
    const at = l.t + LICK.out + hold + LICK.back;
    l.queue.push({ at, cue: { do: 'set', to: { squash: 0, jaw: 0 } } }, { at, cue: { do: 'kick', to: { squash: -3.2, tail: -200 } } });
    l.queue.sort(sorted);
  } else if (cue.do === 'hop') {
    const p = cue.power ?? 1;
    aim(l, { squash: 0 });
    kick(l, { shiftY: -900 * p, squash: 3 * p, tail: 300 * p, crest: 8 * p });
    l.queue.push({ at: l.t + 0.27, cue: { do: 'kick', to: { squash: -3 * p, tail: -260 * p } } });
    l.queue.sort(sorted);
  } else if (cue.do === 'spin') l.spin = { start: l.t, time: cue.time, way: cue.way ?? 1 };
  else if (cue.do === 'world') {
    if (cue.world) l.world = newWorld(cue.world, l.t);
    else if (l.world) l.world.gone = l.t;
  }
  else if (cue.do === 'stop' && l.world) {
    const w = l.world;
    w.from = w.camera;
    w.stop = cue.stop;
    w.moved = l.t;
  } else if (cue.do === 'land' && l.world) l.world.landed[cue.piece] = l.t;
}

/**
 * Entrega um roteiro. `fresh` larga o que ainda não aconteceu do anterior: uma tela nova não espera a que passou. Sem forma ou cor no
 * roteiro novo, ele volta a ser o camaleão colorido.
 */
export function perform(l: Leon, cues: Cue[], fresh: boolean) {
  'worklet';
  if (fresh) {
    l.queue = [];
    // O que ficou pela metade volta ao normal, para o próximo roteiro partir do mesmo lugar.
    aim(l, { squash: 0, shiftX: 0, shiftY: 0, tilt: 0, jaw: 0, ribbons: 0, wag: 0, walk: 0, jog: 0 });
    reopen(l);
    if (l.form !== 'chameleon' && !cues.some((c) => c.do === 'form')) act(l, { do: 'form', form: 'chameleon' });
    if (l.paint.color !== null && !cues.some((c) => c.do === 'paint')) act(l, { do: 'paint', color: null, drops: false });
  }
  for (const cue of cues) {
    const at = l.t + (cue.at ?? 0);
    l.queue.push({ at, cue });
    // Todo salto começa com um agachamento, e toda troca de rosto, com uma piscada.
    if (cue.do === 'jump' && !cue.keep) l.queue.push({ at: at - 0.13, cue: { do: 'set', to: { squash: -0.2 } } });
    if (cue.do === 'form') l.queue.push({ at: at - 0.15, cue: { do: 'set', to: { squash: -0.17 } } });
    if (cue.do === 'face' || cue.do === 'form') l.queue.push({ at: at - 0.07, cue: { do: 'set', to: { open: 0 } } });
    if (cue.do === 'lick') l.queue.push({ at: at - 0.1, cue: { do: 'set', to: { squash: -0.13, jaw: 0.6 } } });
    if (cue.do === 'hop') l.queue.push({ at: at - 0.09, cue: { do: 'set', to: { squash: -0.12 * (cue.power ?? 1) } } });
  }
  l.queue.sort(sorted);
}

function travel(l: Leon) {
  'worklet';
  const trip = l.trip;
  if (!trip) return;
  const p = clamp01((l.t - trip.start) / trip.time);
  // Andando, o passo é igual do começo ao fim, só com as pontas macias.
  const k = trip.high > 0 ? p : trip.walk ? (p < 0.12 ? (p * p) / 0.24 : p > 0.88 ? 0.88 - (1 - p) ** 2 / 0.24 : p - 0.06) / 0.88 : p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
  l.place = {
    x: mix(trip.from.x, trip.to.x, k),
    y: mix(trip.from.y, trip.to.y, k) - 4 * trip.high * p * (1 - p),
    size: mix(trip.from.size, trip.to.size, smooth(p)),
  };
  if (p >= 1) {
    l.place = { ...trip.to };
    l.trip = null;
    l.aim[AT.walk] = 0;
  }
}

/** O que ele faz sozinho: pisca, olha em volta e mexe o rabo. Nada disso se repete igual. */
function live(l: Leon) {
  'worklet';
  if (l.t > l.nextBlink) {
    l.nextBlink = l.t + 1.7 + random(l) * 2.6;
    const f = FACES[l.face];
    if (!f.smile && !f.squeeze) {
      const shut: Cue = { do: 'set', to: { open: 0 } };
      act(l, shut);
      l.queue.push({ at: l.t + 0.085, cue: { do: 'open' } });
      if (random(l) < 0.22) l.queue.push({ at: l.t + 0.23, cue: shut }, { at: l.t + 0.315, cue: { do: 'open' } });
      l.queue.sort(sorted);
    }
  }
  if (l.t > l.nextGaze) {
    l.nextGaze = l.t + 0.9 + random(l) * 1.5;
    l.gaze = random(l) < 0.6 ? { x: (random(l) - 0.5) * 0.7, y: (random(l) - 0.5) * 0.6 } : { x: 0, y: 0 };
    const mood = random(l);
    if (mood < 0.3) kick(l, { tail: mood < 0.15 ? 160 : -160, curlIn: -1.6 });
  }
}

function tick(l: Leon) {
  'worklet';
  const dt = 1 / HZ;
  l.t += dt;
  while (l.queue.length > 0 && l.queue[0]!.at <= l.t) act(l, l.queue.shift()!.cue);
  live(l);
  const { x: beforeX, y: before } = l.place;
  travel(l);

  const { look, gaze, v, speed, aim: goal } = l;
  const unit = Math.max(0.05, l.place.size / TALL);
  let [yaw, pitch] = [look.x, look.y];
  if (look.point) {
    const dx = look.x - l.place.x;
    if (dx * goal[AT.side] < -60 * unit) face(l, -goal[AT.side]);
    yaw = Math.tanh((dx * goal[AT.side] - 31 * unit) / (150 * unit));
    pitch = Math.tanh((look.y - l.place.y + 72 * unit) / (150 * unit));
  }
  goal[AT.yaw] = yaw + gaze.x * (look.point ? 0.3 : 1);
  goal[AT.pitch] = pitch + gaze.y * (look.point ? 0.3 : 1);

  for (let i = 0; i < v.length; i++) {
    speed[i] += (TUNING[i][1] * (goal[i] - v[i]) - TUNING[i][2] * speed[i]) * dt;
    v[i] += speed[i] * dt;
  }
  if (l.morphing) {
    const to = OUTLINES[l.form];
    let far = 0;
    for (let i = 0; i < to.length; i++) {
      l.pointSpeed[i] += (228 * (to[i] - l.points[i]) - 17.5 * l.pointSpeed[i]) * dt;
      l.points[i] += l.pointSpeed[i] * dt;
      far = Math.max(far, Math.abs(to[i] - l.points[i]) + Math.abs(l.pointSpeed[i]) * 0.05);
    }
    if (far < 0.1) l.morphing = false;
  }
  l.stride += Math.abs(l.place.x - beforeX) / (23 * Math.max(0.3, unit)) + v[AT.jog] * dt;
  // Quem sobe ou desce depressa deixa o rabo para trás.
  const drag = ((l.place.y - before) / unit) * 0.045 + speed[AT.shiftY] * 0.0003;
  l.trail.pop();
  l.trail.unshift([v[AT.tail], v[AT.curlIn], v[AT.curlOut], Math.max(-0.9, Math.min(0.9, drag))]);
  if (l.spin && l.t >= l.spin.start + l.spin.time) l.spin = null;
  if (l.lick && l.t >= l.lick.start + LICK.out + l.lick.hold + LICK.back) l.lick = null;
  const w = l.world;
  if (w?.gone && l.t - w.gone > LEAVE) l.world = null;
  else if (w) w.camera = mix(w.from, w.stop, smooth((l.t - w.moved + 0.05) / 0.8));
}

/** Anda o relógio. Depois de uma pausa longa, como o app em segundo plano, continua de onde estava. */
export function advance(l: Leon, seconds: number) {
  'worklet';
  l.spare += Math.min(seconds, 0.1);
  while (l.spare >= 1 / HZ) {
    l.spare -= 1 / HZ;
    tick(l);
  }
}

/** Com "Reduzir movimento": faz tudo o que falta de uma vez e para na última pose. */
export function finish(l: Leon) {
  'worklet';
  for (let i = 0; i < 400 && l.queue.length > 0; i++) {
    const { at, cue } = l.queue.shift()!;
    l.t = Math.max(l.t, at);
    // Entrar e sair da mola não importa: só o destino.
    if (cue.do !== 'kick' && cue.do !== 'hop' && cue.do !== 'spin' && cue.do !== 'lick') act(l, cue);
    if (l.trip) {
      l.t = Math.max(l.t, l.trip.start + l.trip.time);
      travel(l);
    }
  }
  reopen(l);
  l.spin = null;
  l.lick = null;
  l.t += 2;
  aim(l, { squash: 0, walk: 0, jaw: 0, yaw: l.look.point ? 0.2 : l.look.x, pitch: l.look.point ? 0.2 : l.look.y });
  l.v = [...l.aim];
  l.speed = l.speed.map(() => 0);
  l.points = [...OUTLINES[l.form]];
  l.pointSpeed = l.pointSpeed.map(() => 0);
  l.morphing = false;
  if (l.world?.gone) l.world = null;
  if (l.world) {
    l.world.camera = l.world.stop;
    // Com tudo já assentado: a água cheia, os blocos acesos.
    for (const piece in l.world.landed) l.world.landed[piece] -= 20;
  }
}
