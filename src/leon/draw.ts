/** Desenha o Leon em um quadro do Skia, a partir do estado do motor. Roda na linha das animações. */
import { ClipOp, PaintStyle, Skia, TileMode, type SkCanvas, type SkPaint, type SkPath } from '@shopify/react-native-skia';

import { TIME } from '@/theme/motion';
import { filled, ink, lined, type Kit } from './brushes';
import { AT, clamp01, FEET, LICK, mix, smooth, TALL, type Leon, type Spring } from './engine';
import { TAIL_CHAIN } from './shapes';
import { carry, drawWorldBack, drawWorldFront } from './world';

const INK = '#0b0c0d';
const TONGUE = '#ff7d92';
const LEG = 12.2;
/** Da cabeça ao rabo, as cores dos treinos, como no camaleão do site. */
const SKIN = ['#3ecb74', '#3d8bff', '#a071ff', '#ff5140', '#ff9d2e'];
const SPREAD = [0, 0.3, 0.55, 0.78, 1];
const RIBBONS = ['#ff7ac8', '#ff9d2e', '#a071ff', '#3d8bff', '#ff5140'];

const quad = (points: number[]): SkPath => {
  'worklet';
  const b = Skia.PathBuilder.Make().moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 4) b.quadTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
  return b.detach();
};

function outline(l: Leon): SkPath {
  'worklet';
  const n = l.points.length / 2;
  const crest = l.v[AT.crest] * l.v[AT.legs];
  const core = l.v[AT.core];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    let x = l.points[i * 2];
    let y = l.points[i * 2 + 1];
    // A crista sobe quando ele se anima; o fogo tremula mais perto da ponta.
    const near = Math.exp(-((Math.min(i, n - i) / 5.3) ** 2));
    y -= crest * 9 * near;
    x -= crest * 2 * near;
    if (core > 0.02) {
      const tip = clamp01((20 - y) / 100) * core;
      const x0 = x;
      x += Math.sin(l.t * 9 + y * 0.05) * 10 * tip;
      y += Math.sin(l.t * 13 + x0 * 0.09) * 7 * tip;
    }
    xs.push(x);
    ys.push(y);
  }
  const b = Skia.PathBuilder.Make().moveTo((xs[n - 1] + xs[0]) / 2, (ys[n - 1] + ys[0]) / 2);
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    b.quadTo(xs[i], ys[i], (xs[i] + xs[k]) / 2, (ys[i] + ys[k]) / 2);
  }
  return b.close().detach();
}

function tail(l: Leon): SkPath {
  'worklet';
  let x = l.v[AT.tailX];
  let y = l.v[AT.tailY];
  const b = Skia.PathBuilder.Make().moveTo(x, y);
  const size = TAIL_CHAIN.link * l.v[AT.tailSize];
  const n = TAIL_CHAIN.turns.length;
  let curl = 0;
  for (let i = 0; i < n; i++) {
    const [lift, inner, outer, drag] = l.trail[i];
    const far = i / n;
    curl += TAIL_CHAIN.turns[i] * (i < 12 ? inner : outer);
    const wag = l.v[AT.wag] * Math.sin(l.t * 6 - i * 0.27) * far * 0.8;
    const angle = TAIL_CHAIN.start + (lift * Math.PI) / 180 + curl + wag + 0.05 * Math.sin(l.t * 1.7 - i * 0.14) * far + drag * (0.3 + far);
    x += Math.cos(angle) * size;
    y += Math.sin(angle) * size;
    b.lineTo(x, y);
  }
  return b.detach();
}

function legs(l: Leon, step: number): SkPath | null {
  'worklet';
  const shown = Math.min(1.1, l.v[AT.legs]);
  if (shown <= 0.04) return null;
  const walk = l.v[AT.walk];
  const drag = Math.abs(l.trail[0][3]);
  const b = Skia.PathBuilder.Make();
  const leg = (x0: number, y0: number, x1: number, phase: number, side: number) => {
    const a = walk * Math.sin(step + phase) * 0.5 + drag * side * 0.8;
    const dx = x1 - x0;
    const dy = (56.9 - y0) * (1 - 0.18 * walk * Math.max(0, Math.cos(step + phase)));
    b.moveTo(x0, y0).lineTo(x0 + (dx * Math.cos(a) + dy * Math.sin(a)) * shown, y0 + (dy * Math.cos(a) - dx * Math.sin(a)) * shown);
  };
  leg(22, 28, 26.6, 0, 1);
  leg(-8.4, 32, -5.3, Math.PI, -1);
  return b.detach();
}

/** O corpo inteiro de uma cor: a de uma modalidade ou, com `null`, o degradê. */
function skin(canvas: SkCanvas, kit: Kit, paint: SkPaint, color: string | null, parts: { body: SkPath; tail: SkPath; legs: SkPath | null }, edge: number, opacity: number) {
  'worklet';
  paint.setColor(ink(kit, color ?? '#ffffff'));
  kit.rainbow ??= Skia.Shader.MakeLinearGradient({ x: 72, y: -22 }, { x: -80, y: 46 }, SKIN.map((c) => ink(kit, c)), SPREAD, TileMode.Clamp);
  paint.setShader(color ? null : kit.rainbow);
  paint.setAlphaf(opacity);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(LEG);
  if (parts.legs) canvas.drawPath(parts.legs, paint);
  canvas.drawPath(parts.tail, paint);
  paint.setStrokeWidth(Math.max(0.5, edge));
  canvas.drawPath(parts.body, paint);
  paint.setStyle(PaintStyle.Fill);
  canvas.drawPath(parts.body, paint);
}

function eye(canvas: SkCanvas, kit: Kit, l: Leon) {
  'worklet';
  const v = l.v;
  const size = v[AT.eyeSize];
  const x = v[AT.eyeX] + v[AT.yaw] * 4;
  const y = v[AT.eyeY] + v[AT.pitch] * 3.5 - v[AT.crest] * 2;
  const smile = Math.min(1.1, v[AT.smile]);
  const tight = Math.min(1.1, v[AT.squeeze]);
  if (smile > 0.06) {
    // O traço já nasce quase inteiro: pequeno demais, ele parecia sem olho no meio da troca.
    const a = 13.5 * size * Math.max(0.8, smile);
    const h = (v[AT.curve] > 0 ? -13 : 9) * size * smile;
    canvas.drawPath(quad([x - a, y - h * 0.42, x, y + h * 1.15, x + a, y - h * 0.42]), lined(kit, INK, 6.4 * size));
    return;
  }
  if (tight > 0.06) {
    const a = 9 * size * Math.max(0.8, tight);
    canvas.drawPath(Skia.PathBuilder.Make().moveTo(x - a, y - a * 1.05).lineTo(x + a, y).lineTo(x - a, y + a * 1.05).detach(), lined(kit, INK, 6.4 * size));
    return;
  }
  const open = Math.min(1.1, Math.max(0, v[AT.open]));
  const r = 14.6 * size * v[AT.eye];
  const ry = Math.max(3, r * open);
  const rx = r * (1 + 0.08 * (1 - open));
  canvas.drawOval(Skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2), filled(kit, INK));
  if (open <= 0.15) return;
  const lx = v[AT.yaw] * r * 0.46;
  const ly = v[AT.pitch] * ry * 0.46;
  const shine = Math.min(r * 0.42, ry * 0.62);
  canvas.drawOval(Skia.XYWHRect(x + lx - r * 0.42, y + ly - shine, r * 0.84, shine * 2), filled(kit, '#ffffff'));
  canvas.drawCircle(x - lx * 0.75 - r * 0.1, y - ly * 0.7 + ry * 0.25, r * 0.12 * open, filled(kit, '#ffffff', 0.55));
}

function mouth(canvas: SkCanvas, kit: Kit, l: Leon) {
  'worklet';
  const shown = l.v[AT.legs];
  const jaw = Math.min(1.2, l.v[AT.jaw]) * shown;
  const lip = l.v[AT.mouth] * shown;
  if (jaw > 0.05) canvas.drawPath(quad([70, 9, 52, 9 - 3 * jaw, 40, 16, 54, 20 + 15 * jaw, 70, 9]), filled(kit, INK));
  else if (Math.abs(lip) > 0.08) canvas.drawPath(quad([60, 13 + (lip < 0 ? 4 : 0), 48, 17 + 9 * lip, 37, lip > 0 ? 15 : 18]), lined(kit, INK, 5, Math.abs(lip) * 1.4));
}

/** O que só existe em algumas formas: o mostrador do cronômetro, o miolo da chama e a folha da maçã. */
function extras(canvas: SkCanvas, kit: Kit, l: Leon) {
  'worklet';
  const dial = clamp01(l.v[AT.dial]);
  if (dial > 0.03) {
    canvas.drawCircle(0, 5, 49, lined(kit, INK, 7, 0.32 * dial));
    canvas.drawArc(Skia.XYWHRect(-49, -44, 98, 98), -90, (l.t * 240) % 360, false, lined(kit, '#ffffff', 7, dial));
  }
  const core = clamp01(l.v[AT.core]);
  if (core > 0.03) {
    const x = 2 * Math.sin(l.t * 8);
    const b = Skia.PathBuilder.Make().moveTo(2 + x, -24).cubicTo(16 + x, -6, 42 + x, 2, 42 + x, 30).cubicTo(42 + x, 52, 24 + x, 66, x, 66);
    b.cubicTo(-24 + x, 66, -42 + x, 52, -42 + x, 29).cubicTo(-42 + x, 12, -30 + x, 4, -24 + x, -6).cubicTo(-20 + x, 0, -12 + x, -2, -8 + x, -8).cubicTo(-4 + x, -14, -2 + x, -18, 2 + x, -24);
    canvas.drawPath(b.close().detach(), filled(kit, '#ffd35c', 0.9 * core));
  }
}
function leaf(canvas: SkCanvas, kit: Kit, l: Leon) {
  'worklet';
  const size = l.v[AT.leaf];
  if (size <= 0.02) return;
  canvas.save();
  canvas.translate(0, -46);
  canvas.scale(size, size);
  canvas.rotate(4 * Math.sin(l.t * 3), 0, 0);
  canvas.drawPath(quad([0, 6, -1, -10, 5, -20]), lined(kit, '#c98a5a', 8));
  canvas.drawPath(Skia.PathBuilder.Make().moveTo(5, -10).cubicTo(10, -32, 30, -36, 44, -30).cubicTo(38, -12, 22, -4, 5, -10).detach(), filled(kit, '#3ecb74'));
  canvas.restore();
}

/** Fitas de luz que giram em volta dele enquanto pensa. As de trás passam atrás do corpo. */
function ribbons(canvas: SkCanvas, kit: Kit, l: Leon, front: boolean) {
  'worklet';
  const on = l.v[AT.ribbons];
  if (on <= 0.02) return;
  for (let i = 0; i < RIBBONS.length; i++) {
    const lean = 0.5 + i * 0.63 + l.t * 0.35 * (i % 2 ? 1 : -1);
    const turn = i * 1.26 + l.t * 0.5;
    const pace = (4.4 + i * 0.55) * (i % 2 ? -1 : 1);
    const reach = (98 + i * 5) * (0.55 + 0.45 * on);
    let px = 0;
    let py = 0;
    for (let k = 0; k <= 16; k++) {
      const a = l.t * pace + i * 2 - Math.sign(pace) * k * 0.13;
      const y0 = Math.sin(a) * Math.cos(lean);
      const x = (Math.cos(a) * Math.cos(turn) - y0 * Math.sin(turn)) * reach;
      const y = (Math.cos(a) * Math.sin(turn) + y0 * Math.cos(turn)) * reach * 0.92;
      if (k > 0 && Math.sin(a) * Math.sin(lean) >= 0 === front) canvas.drawLine(px, py, x, y, lined(kit, RIBBONS[i], 8.5 * (1 - k / 19) * clamp01(on), on * 1.4));
      px = x;
      py = y;
    }
  }
}

/** Gotas de cor que saltam quando ele se pinta. */
function drops(canvas: SkCanvas, kit: Kit, l: Leon) {
  'worklet';
  const k = (l.t - l.paint.start - 0.12) / 0.6;
  if (!l.paint.drops || k <= 0 || k >= 1) return;
  const out = 1 - (1 - k) ** 3;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.06 + (i / 6) * 0.88);
    canvas.drawCircle(Math.cos(a) * (50 + 95 * out), -10 + Math.sin(a) * (40 + 85 * out) + 40 * k * k, 7 * (1 - k * 0.7), filled(kit, l.paint.color ?? SKIN[i % 5], 1 - k * k));
  }
}

function draw(canvas: SkCanvas, kit: Kit, l: Leon, dark: boolean) {
  'worklet';
  const { v, place } = l;
  const unit = place.size / TALL;
  if (!l.shown || unit < 0.02) return;
  const world = l.world ? carry(l.world, l.t) : { x: 0, y: 0, tilt: 0 };
  const at = (s: Spring) => v[AT[s]];

  let side = at('side');
  if (Math.abs(side) < 0.06) side = side < 0 ? -0.06 : 0.06;
  const facing = Math.sign(side);
  const step = l.stride;
  const walk = at('walk');
  const breath = 1 + 0.012 * Math.sin(l.t * 2.6);
  const sx = (1 - at('squash') * 0.62) * side;
  const sy = (1 + at('squash')) * breath;
  let spin = 0;
  if (l.spin && l.t >= l.spin.start) {
    const p = clamp01((l.t - l.spin.start) / l.spin.time);
    // Passa um pouco do ponto dos dois lados: pega impulso e assenta.
    const c = 1.55;
    spin = (p < 0.5 ? ((2 * p) ** 2 * ((c + 1) * 2 * p - c)) / 2 : ((2 * p - 2) ** 2 * ((c + 1) * (p * 2 - 2) + c) + 2) / 2) * 360 * l.spin.way * facing;
  }
  const tilt = at('tilt') * facing + world.tilt + walk * Math.sin(step * 2) * 1.6;
  const x = place.x + world.x + (at('shiftX') * facing + walk * Math.sin(step * 2) * 1.8) * unit;
  const y = place.y + world.y + (at('shiftY') * 0.55 - walk * Math.abs(Math.sin(step)) * 3.2) * unit;
  const stand = (wide: number) => {
    canvas.save();
    canvas.translate(x, y);
    // Girando, roda em volta do meio; de resto, tudo parte dos pés.
    if (spin) canvas.rotate(spin, 0, -55 * unit);
    canvas.rotate(tilt, 0, 0);
    canvas.scale(unit * wide, unit * sy);
    canvas.translate(0, -FEET);
  };

  stand(Math.abs(sx));
  ribbons(canvas, kit, l, false);
  canvas.restore();

  stand(sx);
  const parts = { body: outline(l), tail: tail(l), legs: legs(l, step) };
  const done = smooth((l.t - l.paint.start) / (TIME.swap / 700));
  // Em tamanho pequeno a luz em volta não aparece, e custaria o mesmo.
  if (place.size > 70) skin(canvas, kit, kit.glow, done > 0.5 ? l.paint.color : l.paint.before, parts, at('edge'), dark ? 0.55 : 0.3);
  leaf(canvas, kit, l);
  if (done < 1) {
    skin(canvas, kit, kit.skin, l.paint.before, parts, at('edge'), 1);
    canvas.save();
    const edge = 118 - 262 * done;
    canvas.clipPath(Skia.PathBuilder.Make().moveTo(130, -140).lineTo(edge + 14, -140).lineTo(edge - 14, 160).lineTo(130, 160).close().detach(), ClipOp.Intersect, true);
    skin(canvas, kit, kit.skin, l.paint.color, parts, at('edge'), 1);
    canvas.restore();
  } else skin(canvas, kit, kit.skin, l.paint.color, parts, at('edge'), 1);
  extras(canvas, kit, l);
  eye(canvas, kit, l);
  mouth(canvas, kit, l);
  canvas.restore();

  stand(Math.abs(sx));
  ribbons(canvas, kit, l, true);
  drops(canvas, kit, l);
  canvas.restore();

  const lick = l.lick;
  if (!lick || l.t < lick.start) return;
  const q = l.t - lick.start;
  const k = q < LICK.out ? 1 - (1 - q / LICK.out) ** 2.2 : q < LICK.out + lick.hold ? 1 : 1 - clamp01((q - LICK.out - lick.hold) / LICK.back) ** 1.6;
  const bx = x + 70 * unit * sx;
  const by = y + (8 - FEET) * unit * sy;
  const tx = mix(bx, lick.x, k);
  const ty = mix(by, lick.y, k);
  const long = Math.hypot(tx - bx, ty - by) || 1;
  const wave = Math.sin(q * 40) * 16 * k * unit;
  const thick = Math.max(3.5, 8 * unit);
  canvas.drawPath(quad([bx, by, (bx + tx) / 2 - ((ty - by) / long) * wave, (by + ty) / 2 + ((tx - bx) / long) * wave - long * 0.05, tx, ty]), lined(kit, TONGUE, thick));
  canvas.drawCircle(tx, ty, thick * 0.95, filled(kit, TONGUE));
}

/** Um quadro inteiro: o que fica atrás dele, ele, e o que passa na frente, como a água do copo. */
export function drawScene(canvas: SkCanvas, kit: Kit, l: Leon, dark: boolean) {
  'worklet';
  if (l.world) drawWorldBack(canvas, kit, l.world, l.t);
  draw(canvas, kit, l, dark);
  if (l.world) drawWorldFront(canvas, kit, l.world, l.t);
}
