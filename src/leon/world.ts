/** As paradas do percurso dos números: copo d'água, blocos de proteína, torradeira, abacate e o anel da energia. */
import { ClipOp, Skia, type SkCanvas, type SkPath } from '@shopify/react-native-skia';

import { filled, lined, type Kit } from './brushes';
import { clamp01, mix, smooth } from './engine';
import { AVOCADO_TOP, BLOCK_TOP, BLOCKS, GROUND, LEAVE, RING, TOASTER_TOP, WATER_TOP, type World } from './world-state';

const BLUE = '#3d8bff';
const ORANGE = '#ff9d2e';
const YELLOW = '#ffd35c';
const PINK = '#ff7ac8';
/** Copinhos que cabem em uma fileira. */
const MAX_ROW = 10;
const BROWN = '#4a3a12';

const out = (x: number) => {
  'worklet';
  return 1 - (1 - clamp01(x)) ** 3;
};
/** Quanto tempo desde que ele tocou na peça. Antes disso, negativo. */
const since = (w: World, piece: number, t: number) => {
  'worklet';
  const at = w.landed[piece];
  return at === undefined ? -1 : t - at;
};
/** Balanço que vai morrendo. */
const wobble = (q: number, speed: number, stop: number) => {
  'worklet';
  return q > 0 ? Math.exp(-stop * q) * Math.cos(speed * q) : 0;
};

const sway = (q: number) => {
  'worklet';
  return q > 0 ? 13 * Math.exp(-0.55 * q) * Math.sin(q * 4.6) : 0;
};
const heat = (w: World, t: number) => {
  'worklet';
  const q = since(w, 2, t);
  return w.stop === 2 ? smooth(q / 0.5) : 0;
};
const level = (w: World, t: number) => {
  'worklet';
  const q = since(w, 0, t);
  return mix(GROUND - 60, WATER_TOP, out(q / 1.7)) + 14 * wobble(q, 22, 3.2);
};

/** Quanto a peça carrega o Leon: boiando, tremendo na torradeira ou balançando no abacate. */
export function carry(w: World, t: number): { x: number; y: number; tilt: number } {
  'worklet';
  const s = w.scale;
  if (w.stop === 0) {
    const q = smooth((since(w, 0, t) - 0.3) / 0.5);
    return { x: 0, y: 8 * Math.sin(t * 3.1) * q * s, tilt: 5 * Math.sin(t * 2.3) * q };
  }
  if (w.stop === 2) return { x: 3 * Math.sin(t * 70) * heat(w, t) * s, y: 0, tilt: 0 };
  if (w.stop === 3) {
    const a = (sway(since(w, 3, t)) * Math.PI) / 180;
    return { x: Math.sin(a) * 500 * s, y: (1 - Math.cos(a)) * 500 * s, tilt: sway(since(w, 3, t)) * 0.8 };
  }
  return { x: 0, y: 0, tilt: 0 };
}

const box = (canvas: SkCanvas, kit: Kit, x: number, y: number, width: number, height: number, r: number, color: string, opacity = 1) => {
  'worklet';
  canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, width, height), r, r), filled(kit, color, opacity));
};
const shadow = (canvas: SkCanvas, kit: Kit, w: World, wide: number) => {
  'worklet';
  canvas.drawOval(Skia.XYWHRect(540 - wide, GROUND - 8, wide * 2, 32), filled(kit, '#000000', w.dark ? 0.35 : 0.1));
};

const glass = (): SkPath => {
  'worklet';
  const b = Skia.PathBuilder.Make().moveTo(330, 860).lineTo(368, 1452).quadTo(371, GROUND, 400, GROUND).lineTo(680, GROUND);
  return b.quadTo(709, GROUND, 712, 1452).lineTo(750, 860).detach();
};
const waves = (top: number, t: number): SkPath => {
  'worklet';
  const b = Skia.PathBuilder.Make().moveTo(320, GROUND);
  for (let x = 320; x <= 760; x += 20) b.lineTo(x, top + 9 * Math.sin(x * 0.022 + t * 5) + 5.4 * Math.sin(x * 0.041 - t * 3.4));
  return b.lineTo(760, GROUND).close().detach();
};

function waterBack(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  shadow(canvas, kit, w, 230);
  const cup = glass();
  canvas.drawPath(cup, filled(kit, w.dark ? '#ffffff' : BLUE, 0.07));
  canvas.save();
  canvas.clipPath(cup, ClipOp.Intersect, true);
  canvas.drawPath(waves(level(w, t), t), filled(kit, w.dark ? '#1c56b8' : '#7db1ff'));
  canvas.restore();
}
function waterFront(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  const cup = glass();
  const top = level(w, t);
  const q = since(w, 0, t);
  canvas.save();
  canvas.clipPath(cup, ClipOp.Intersect, true);
  canvas.drawPath(waves(top + 16, t + 0.7), filled(kit, '#4b95ff', 0.34));
  if (q > 0)
    for (let i = 0; i < 12; i++) {
      const k = (t * 0.5 + i * 0.37) % 1;
      canvas.drawCircle(400 + ((i * 97) % 290), GROUND - 20 - k * (GROUND - 60 - top), 5 + (i % 4) * 3, filled(kit, '#ffffff', 0.35 * Math.sin(Math.PI * k)));
    }
  canvas.restore();
  canvas.drawPath(cup, lined(kit, w.dark ? '#dfe8f5' : '#7f97b8', 9, 0.75));
  canvas.drawLine(377, 920, 402, 1380, lined(kit, '#ffffff', 16, 0.35));
  if (q > 0 && q < 0.9)
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * (0.12 + (0.76 * i) / 13);
      const v = 700 + ((i * 173) % 420);
      canvas.drawCircle(540 + Math.cos(a) * v * q * 0.7, 900 + Math.sin(a) * v * q + 1500 * q * q, (9 + (i % 4) * 5) * (1 - q * 0.6), filled(kit, '#5ea0ff'));
    }
  // Copinhos: um para cada 300 ml do dia, em até duas fileiras.
  const perRow = w.cups > MAX_ROW ? Math.ceil(w.cups / 2) : w.cups;
  for (let i = 0; i < w.cups; i++) {
    const grown = out((q - 0.8 - i * 0.05) / 0.3);
    if (grown <= 0) continue;
    const row = Math.floor(i / perRow);
    const inRow = row === 0 ? perRow : w.cups - perRow;
    const small = w.cups > MAX_ROW ? 0.82 : 1;
    canvas.save();
    canvas.translate(540 + ((i % perRow) - (inRow - 1) / 2) * 92 * small, 1580 + row * 88);
    canvas.scale(grown * small, grown * small);
    const cupSide = Skia.PathBuilder.Make().moveTo(-28, -36).lineTo(-21, 34).quadTo(-20, 40, -14, 40).lineTo(14, 40).quadTo(20, 40, 21, 34).lineTo(28, -36).detach();
    const full = smooth((q - 1.1 - i * 0.11) / 0.25);
    canvas.save();
    canvas.clipRect(Skia.XYWHRect(-30, 40 - 62 * full, 60, 70), ClipOp.Intersect, true);
    canvas.drawPath(cupSide, filled(kit, BLUE));
    canvas.restore();
    canvas.drawPath(cupSide, lined(kit, w.dark ? '#8fb9f7' : '#5f86bf', 5));
    canvas.restore();
  }
}

function protein(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  const pitch = Math.min(234, 936 / w.meals);
  const width = pitch - Math.min(22, pitch * 0.12);
  for (let i = 0; i < w.meals; i++) {
    const q = since(w, BLOCKS + i, t);
    const x = 540 + (i - (w.meals - 1) / 2) * pitch - width / 2;
    const y = BLOCK_TOP + (q > 0 ? 26 * wobble(q, 20, 7) : 0);
    box(canvas, kit, x, y, width, GROUND - BLOCK_TOP + 60, Math.min(34, width / 4), q > 0 ? ORANGE : w.dark ? '#2b231a' : '#f3e2cc');
    if (q > 0) box(canvas, kit, x, y, width, 18, 9, '#ffc27a');
  }
}

function toasterBack(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  shadow(canvas, kit, w, 310);
  box(canvas, kit, 300, TOASTER_TOP - 14, 480, 60, 20, '#7c4a10');
  box(canvas, kit, 330, TOASTER_TOP - 4, 420, 40, 14, '#2a1a08');
  box(canvas, kit, 330, TOASTER_TOP - 4, 420, 40, 14, '#ff7a1a', heat(w, t));
}
function toasterFront(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  const hot = heat(w, t);
  const q = since(w, 2, t);
  const gone = w.stop > 2 ? t - w.moved : -1;
  const lever = 170 * (gone >= 0 ? 1 - out(gone / 0.12) : q > 0 ? out(q / 0.15) : 0);
  const top = TOASTER_TOP;
  canvas.save();
  canvas.translate(3 * Math.sin(t * 70) * hot, 14 * wobble(q, 24, 7) - 20 * wobble(gone, 24, 6));
  box(canvas, kit, 255, top + 18, 570, GROUND - top - 40, 80, YELLOW);
  box(canvas, kit, 255, top + 18, 570, 60, 40, '#ffe59a');
  box(canvas, kit, 300, GROUND - 34, 90, 34, 12, BROWN);
  box(canvas, kit, 690, GROUND - 34, 90, 34, 12, BROWN);
  box(canvas, kit, 842, top + 90, 18, 230, 9, BROWN);
  box(canvas, kit, 818, top + 90 + lever, 70, 44, 18, w.dark ? '#fff4d0' : '#c99b1f');
  for (let i = 0; i < 3; i++) box(canvas, kit, 330 + i * 62, top + 170, 30, 180, 15, '#e0ac2c');
  canvas.drawCircle(655, top + 258, 82, filled(kit, '#e0ac2c'));
  canvas.drawArc(Skia.XYWHRect(595, top + 198, 120, 120), -90, 360 * clamp01(q / 2.4), false, lined(kit, '#0b0c0d', 14));
  canvas.restore();
  if (hot > 0.02)
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.8 + i / 3) % 1;
      const y = top - 150 - k * 150;
      const steam = Skia.PathBuilder.Make().moveTo(400 + i * 140, y).rQuadTo(22, -24, 0, -48).rQuadTo(-22, -24, 0, -48).detach();
      canvas.drawPath(steam, lined(kit, w.dark ? '#ffd9a0' : '#d8a45a', 12, 0.5 * Math.sin(Math.PI * k) * hot));
    }
  if (gone > 0 && gone < 1.3)
    for (const d of [-1, 1]) {
      canvas.save();
      canvas.translate(540 + d * (110 + 260 * gone), top - 20 - 1500 * gone + 1500 * gone * gone);
      canvas.rotate(d * 330 * gone, 0, 0);
      box(canvas, kit, -72, -82, 144, 90, 44, '#c9782a');
      box(canvas, kit, -62, -40, 124, 120, 12, '#c9782a');
      box(canvas, kit, -56, -64, 112, 62, 30, '#f0bd72');
      box(canvas, kit, -46, -26, 92, 90, 6, '#f0bd72');
      canvas.restore();
    }
}

function avocado(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  const q = since(w, 3, t);
  shadow(canvas, kit, w, 200);
  canvas.save();
  canvas.rotate(sway(q), 540, GROUND);
  canvas.translate(540, GROUND);
  const press = 10 * wobble(q, 20, 6);
  canvas.scale(1 + press * 0.006, 1 - press * 0.006);
  const pear = (top: number, neck: number, waist: number, belly: number, wide: number, bottom: number, color: string) => {
    const b = Skia.PathBuilder.Make().moveTo(0, top).cubicTo(neck * 0.6, top, neck * 0.85, top * 0.86, neck, waist).cubicTo(neck * 1.2, waist * 0.78, wide, belly * 1.6, wide, belly);
    b.cubicTo(wide, belly * 0.4 + bottom * 0.6, wide * 0.58, bottom, 0, bottom).cubicTo(-wide * 0.58, bottom, -wide, belly * 0.4 + bottom * 0.6, -wide, belly);
    b.cubicTo(-wide, belly * 1.6, -neck * 1.2, waist * 0.78, -neck, waist).cubicTo(-neck * 0.85, top * 0.86, -neck * 0.6, top, 0, top);
    canvas.drawPath(b.close().detach(), filled(kit, color));
  };
  pear(AVOCADO_TOP - 20 - GROUND, 118, -350, -140, 210, 0, '#2f7d3a');
  pear(-468, 92, -334, -138, 180, -28, '#d9ec8b');
  pear(-440, 72, -326, -138, 150, -54, '#eaf6ad');
  canvas.drawCircle(0, -150, 84, filled(kit, '#8a5426'));
  canvas.save();
  canvas.rotate(-30, -26, -180);
  canvas.drawOval(Skia.XYWHRect(-48, -194, 44, 28), filled(kit, '#c48a52'));
  canvas.restore();
  canvas.restore();
}

function energy(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  const area = Skia.XYWHRect(RING.x - RING.r, RING.y - RING.r, RING.r * 2, RING.r * 2);
  canvas.drawCircle(RING.x, RING.y, RING.r, lined(kit, w.dark ? '#24282c' : '#dfe4e8', 52));
  const k = smooth((since(w, 4, t) - 0.1) / 1.1);
  let from = 0;
  const tones = [ORANGE, YELLOW, PINK];
  for (let i = 0; i < 3; i++) {
    const long = Math.min(w.shares[i], k - from);
    // A folga entre um arco e outro desconta as pontas redondas.
    if (long > 0.03) canvas.drawArc(area, -90 + (from + 0.014) * 360, (long - 0.028) * 360, false, lined(kit, tones[i], 52));
    from += w.shares[i];
  }
}

/** Desenha só as paradas que a câmera vê, uma tela de distância entre elas. */
function each(canvas: SkCanvas, w: World, t: number, draw: (stop: number) => void) {
  'worklet';
  if (w.gone) {
    const fade = Skia.Paint();
    fade.setAlphaf(clamp01(1 - (t - w.gone) / LEAVE));
    canvas.saveLayer(fade);
  }
  for (let i = 0; i < 5; i++) {
    const away = i - w.camera;
    if (Math.abs(away) >= 1) continue;
    canvas.save();
    canvas.translate(w.left + away * w.width, w.ground - GROUND * w.scale);
    canvas.scale(w.scale, w.scale);
    draw(i);
    canvas.restore();
  }
  if (w.gone) canvas.restore();
}

export function drawWorldBack(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  each(canvas, w, t, (stop) => {
    if (stop === 0) waterBack(canvas, kit, w, t);
    else if (stop === 1) protein(canvas, kit, w, t);
    else if (stop === 2) toasterBack(canvas, kit, w, t);
    else if (stop === 3) avocado(canvas, kit, w, t);
    else energy(canvas, kit, w, t);
  });
}
export function drawWorldFront(canvas: SkCanvas, kit: Kit, w: World, t: number) {
  'worklet';
  each(canvas, w, t, (stop) => {
    if (stop === 0) waterFront(canvas, kit, w, t);
    else if (stop === 2) toasterFront(canvas, kit, w, t);
  });
}
