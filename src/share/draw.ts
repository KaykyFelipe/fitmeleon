import { ClipOp, Skia, TileMode, vec, FillType, type SkPicture } from '@shopify/react-native-skia';

import { EAR } from '@/components/neon/folder';
import { mix, MODALITY_COLORS, SPORT_COLORS, type WorkoutModality } from '@/theme';
import type { Side } from '@/workouts/muscles';
import { createBrush, inkOf, pathOf, type Block, type Brush, type Ink } from './brush';
import { parts, type ShareContent, type ShareModel } from './content';
import type { Kit, Mark } from './kit';

/**
 * Os oito modelos de Compartilhar treino. O mesmo desenho aparece na tela e sai na imagem: nada depende da foto de trás.
 * As medidas são de um quadro de 1080 × 1920, o dos Stories.
 */

export const FRAME = { width: 1080, height: 1920 } as const;

export type Drawn = {
  picture: SkPicture;
  width: number;
  height: number;
  /** Folga em volta, para o brilho e a sombra não serem cortados. */
  bleed: number;
  /** Lugar dele no quadro, enquanto ninguém arrasta. */
  x: number;
  y: number;
};

/** O que cada modelo devolve depois de pintar, com o alto e a esquerda em zero. */
type Size = { width: number; height: number };
type Job = { brush: Brush; content: ShareContent; kit: Kit; color: string; ink: Ink };

const BLEED = 60;
/** Em papel branco ou colorido, a logo de neon fica em uma faixa escura, embaixo: o brilho dela só aparece no escuro. */
const NIGHT = '#0b0c0d';
const FOOT = 142;
/** Distância até a base do quadro. O Instagram cobre o que fica mais embaixo com os botões dele. */
const BOTTOM: Record<Exclude<ShareModel, 'frame'>, number> = { list: 360, clean: 350, band: 360, summary: 350, neon: 330, numbers: 340, card: 360 };

type Trace = { paths: string[]; box: [number, number, number, number] };
/** O esporte em traço, nas medidas de um quadro de 120. */
const TRACE: Record<WorkoutModality, Trace> = {
  gym: { paths: ['M34 30H86M26 10V50M34 14V46M94 10V50M86 14V46M16 20V40M104 20V40M8 30H16M104 30H112'], box: [0, 0, 120, 60] },
  run: { paths: ['M-20 104C10 104 6 66 34 64S66 92 84 74S70 22 104 14S134 26 146 8'], box: [-26, 2, 178, 108] },
  crossfit: { paths: ['M37 47C22 30 27 8 46 8H74C93 8 98 30 83 47C97 55 104 69 104 84C104 99 97 111 86 120H34C23 111 16 99 16 84C16 69 23 55 37 47Z', 'M48 42C41 32 43 22 51 22H69C77 22 79 32 72 42C64 39 56 39 48 42Z'], box: [10, 2, 100, 124] },
  home: { paths: ['M4 62L60 14L116 62M20 52V118H100V52M48 118V84H72V118'], box: [0, 6, 120, 118] },
  // Um cronômetro: serve para a quadra, a água, o tatame e a sala.
  sport: { paths: ['M112 68A50 50 0 1 1 12 68A50 50 0 1 1 112 68Z', 'M62 68V38M50 6H74M62 6V18M100 24L108 32'], box: [8, 2, 108, 120] },
};
/** Largura do traço no modelo Limpo e a grossura dele, nas medidas do traço. */
const TRACE_SIZE: Record<WorkoutModality, [number, number]> = { gym: [330, 5], run: [360, 6], crossfit: [210, 6], home: [230, 6], sport: [220, 6] };
const HOUSE = ['M4 62L60 14L116 62', 'M20 58V150H100V58'];
/** O esporte, grande e apagado, no fundo do Cartão: o mesmo da pasta das fichas. */
const MARK: Record<WorkoutModality, { d: string; width: number }[]> = {
  gym: [{ d: 'M114 60A54 54 0 1 1 6 60A54 54 0 1 1 114 60Z', width: 13 }, { d: 'M89 60A29 29 0 1 1 31 60A29 29 0 1 1 89 60Z', width: 7 }, { d: 'M63.5 60A3.5 3.5 0 1 1 56.5 60A3.5 3.5 0 1 1 63.5 60Z', width: 7 }],
  run: [{ d: TRACE.run.paths[0], width: 11 }],
  crossfit: [{ d: 'M36 52C16 6 104 6 84 52', width: 13 }, { d: 'M79 82A19 19 0 1 1 41 82A19 19 0 1 1 79 82Z', width: 38 }],
  home: [{ d: 'M4 62L60 14L116 62M20 56V118H100V56M48 118V84H72V118', width: 11 }],
  sport: [{ d: 'M112 68A50 50 0 1 1 12 68A50 50 0 1 1 112 68Z', width: 12 }, { d: 'M62 68V38M50 6H74M62 6V18', width: 10 }],
};
/** A orelha da pasta. A dos outros esportes é a coroa do cronômetro. */
const EARS: Record<WorkoutModality, string> = { ...EAR, sport: 'M34 24V15H40V9H28V0H66V9H54V15H60V24Z' };

const BIG = { face: 'title', line: 0.95, track: -0.03 } as const;
const LABEL = { face: 'bodySemiBold' } as const;
const ROUTE = { width: 1000, height: 600 } as const;

const centered = (block: Block, middle: number, y: number) => block.paint(middle - block.width / 2, y);

/** O percurso, com uma bolinha no começo e outra no fim. */
function routeDots(shape: string[]) {
  const points = (line: string) => line.slice(1).split('L').map((p) => p.split(' ').map(Number));
  const last = points(shape[shape.length - 1]);
  return { start: points(shape[0])[0], end: last[last.length - 1] };
}

/** A faixa da logo, no pé do papel. Passa um ponto da borda, para a cor dele não aparecer em volta. */
function foot({ canvas, box, fill, mark, logo, logoHeight }: Brush, width: number, height: number, radius: number) {
  canvas.save();
  canvas.clipRect(Skia.XYWHRect(-2, height - FOOT, width + 4, FOOT + 4), ClipOp.Intersect, true);
  canvas.drawRRect(box(-1, -1, width + 2, height + 2, radius + 1), fill(NIGHT));
  canvas.restore();
  const size = mark === 'icon' ? 490 : 560;
  logo((width - size) / 2, height - (FOOT + logoHeight(size)) / 2, size);
}

/** Os números lado a lado, com o nome embaixo. Encolhem juntos para caber em `room`. */
function numbersRow({ brush, content }: Job, middle: number, y: number, room: number, size: number, gap: number): number {
  const { numbers } = content;
  if (numbers.length === 0) return 0;
  const columns = (s: number) =>
    numbers.map((n) => {
      const value = brush.figure(parts(n.value), { ...BIG, size: s, color: '#ffffff', shadow: true });
      const label = brush.text(n.label, { ...LABEL, size: Math.round(s * 0.31), color: '#ffffff', shadow: true });
      return { value, label, width: Math.max(value.width, label.width) };
    });
  const widthOf = (list: { width: number }[]) => list.reduce((sum, c) => sum + c.width, 0) + gap * (list.length - 1);
  const fit = brush.sizeFor(size, room, (s) => widthOf(columns(s)));
  const list = columns(fit);
  let x = middle - widthOf(list) / 2;
  for (const c of list) {
    centered(c.value, x + c.width / 2, y);
    centered(c.label, x + c.width / 2, y + c.value.height + fit * 0.12);
    x += c.width + gap;
  }
  return list[0].value.height + fit * 0.12 + list[0].label.height;
}

function list({ brush, content, ink }: Job): Size {
  const width = 540;
  const color = inkOf(ink);
  const shadow = ink === 'white';
  brush.logo(0, 0, width, { shadow, light: !shadow });
  let y = brush.logoHeight(width) + 16;
  // Resultado de WOD escrito por extenso pede mais largura que a logo, até o limite do quadro.
  const room = 760;
  for (const [name, value] of content.lines) {
    y += 40;
    const label = brush.text(name, { ...LABEL, size: 42, color, shadow });
    centered(label, width / 2, y);
    y += label.height + 8;
    const number = brush.fitted(value, { ...BIG, size: 96, line: 1, color, shadow }, room, 0.5);
    centered(number, width / 2, y);
    y += number.height;
  }
  return { width, height: y };
}

function clean({ brush, content, ink }: Job): Size {
  const width = 860;
  const middle = width / 2;
  const color = inkOf(ink);
  const shadow = ink === 'white';
  let y = 0;
  if (content.shape.length > 0) {
    const w = 620;
    const scale = w / 1040;
    brush.at(middle - w / 2 + 20 * scale, 20 * scale, scale, () => brush.trace(content.shape.map(pathOf), color, 20, shadow ? 8 : 0));
    y = 640 * scale;
  } else {
    const { paths, box } = TRACE[content.modality];
    const [w, line] = TRACE_SIZE[content.modality];
    const scale = w / box[2];
    brush.at(middle - w / 2 - box[0] * scale, -box[1] * scale, scale, () => brush.trace(paths.map(pathOf), color, line, shadow ? 4 / scale : 0));
    y = box[3] * scale;
  }
  y += 52;
  const [first, ...others] = content.numbers;
  if (first) {
    const size = brush.sizeFor(230, width, (s) => brush.figure(parts(first.value), { ...BIG, size: s, color }).width);
    const value = brush.figure(parts(first.value), { ...BIG, line: 0.9, size, color, shadow });
    centered(value, middle, y);
    y += value.height;
  }
  if (others.length > 0) {
    y += 44;
    const columns = others.map((n) => {
      const value = brush.figure(parts(n.value), { ...BIG, size: 84, color, shadow });
      const label = brush.text(n.label, { ...LABEL, size: 36, color, shadow });
      return { value, label, width: Math.max(value.width, label.width) + 88 };
    });
    let x = middle - columns.reduce((sum, c) => sum + c.width, 0) / 2;
    const height = columns[0].value.height + 12 + columns[0].label.height;
    columns.forEach((c, i) => {
      if (i > 0) brush.canvas.drawRect(Skia.XYWHRect(x - 1.5, y, 3, height), brush.fill(color, 0.5));
      centered(c.value, x + c.width / 2, y);
      centered(c.label, x + c.width / 2, y + c.value.height + 12);
      x += c.width;
    });
    y += height;
  }
  y += 66;
  brush.logo(middle - 310, y, 620, { shadow, light: !shadow });
  return { width, height: y + brush.logoHeight(620) };
}

function band({ brush, content, color }: Job): Size {
  const width = 960;
  const side = 48;
  const inner = width - side * 2;
  const logo = 460;
  const { numbers } = content;
  const top = 42;
  const head = brush.logoHeight(logo);
  const wanted = numbers.length < 3 ? 120 : 104;
  const gap = numbers.length < 3 ? 120 : 44;
  const columns = (size: number) =>
    numbers.map((n) => {
      const value = brush.figure(parts(n.value), { ...BIG, size, color: '#ffffff' });
      const label = brush.text(n.label, { face: 'bodyMedium', size: 36, color: '#c9ccd1' });
      return { value, label, width: Math.max(value.width, label.width) };
    });
  const total = (all: { width: number }[]) => all.reduce((sum, c) => sum + c.width, 0);
  const shown = columns(brush.sizeFor(wanted, inner - gap * (numbers.length - 1), (s) => total(columns(s))));
  const rowTop = top + head + 36 + 2 + 38;
  const height = numbers.length > 0 ? rowTop + shown[0].value.height + 14 + shown[0].label.height + 44 : top * 2 + head;

  brush.canvas.drawRRect(brush.box(0, 0, width, height, 44), brush.fill('#0b0c0d', 0.78));
  brush.logo(side, top, logo, { left: true });
  const name = brush.fitted(content.title, { ...LABEL, size: 36, color: '#ffffff' }, inner - brush.logoWidth(logo) - 38 - 36, 0.86);
  const right = width - side - name.width;
  name.paint(right, top + (head - name.height) / 2);
  brush.canvas.drawCircle(right - 28, top + head / 2, 10, brush.fill(color));
  if (numbers.length > 0) {
    brush.canvas.drawRect(Skia.XYWHRect(side, top + head + 36, inner, 2), brush.fill('#ffffff', 0.18));
    const spread = numbers.length < 3 ? gap : (inner - total(shown)) / (numbers.length - 1);
    let x = side;
    for (const c of shown) {
      c.value.paint(x, rowTop);
      c.label.paint(x, rowTop + c.value.height + 14);
      x += c.width + spread;
    }
  }
  return { width, height };
}

function summary({ brush, content, color }: Job): Size {
  const width = 780;
  const side = 52;
  const inner = width - side * 2;
  const dark = '#0b0c0d';
  const many = content.rows.length > 6;
  const size = many ? 36 : 40;
  const pad = many ? 14 : 19;
  // Mede tudo antes: o papel branco precisa da altura pronta.
  const jobs: (() => void)[] = [];
  let y = 50;
  const title = brush.fitted(content.title, { face: 'title', size: 56, color: dark, track: -0.02 }, inner, 0.7);
  const titleY = y;
  jobs.push(() => title.paint(side, titleY));
  y += title.height;
  if (content.summary) {
    const line = brush.fitted(content.summary, { face: 'bodyMedium', size: 37, color: '#59616a' }, inner, 0.7);
    const lineY = y + 12;
    jobs.push(() => line.paint(side, lineY));
    y = lineY + line.height;
  }
  const barY = y + 32;
  jobs.push(() => brush.canvas.drawRRect(brush.box(side, barY, 88, 7, 3.5), brush.fill(color)));
  y = barY + 7 + 20;
  content.rows.forEach(([name, value], i) => {
    const number = brush.fitted(value, { face: 'titleMedium', size, color: dark }, inner / 2);
    const label = brush.fitted(name, { face: 'bodyMedium', size, color: dark }, inner - number.width - 28, 0.86);
    const rowY = y;
    if (i > 0) jobs.push(() => brush.canvas.drawRect(Skia.XYWHRect(side, rowY, inner, 2), brush.fill('#e6e9ed')));
    const height = Math.max(number.height, label.height);
    jobs.push(() => {
      label.paint(side, rowY + pad + (height - label.height) / 2);
      number.paint(width - side - number.width, rowY + pad + (height - number.height) / 2);
    });
    y += pad * 2 + height;
  });
  if (content.more > 0) {
    const rest = brush.text(`e mais ${content.more}`, { face: 'bodyMedium', size: 34, color: '#59616a' });
    const restY = y + 10;
    jobs.push(() => rest.paint(side, restY));
    y = restY + rest.height;
  }
  const footY = y + 34;
  const height = footY + FOOT;

  const paper = brush.box(0, 0, width, height, 40);
  brush.at(0, 18, 1, () => brush.canvas.drawRRect(paper, brush.blurred(brush.fill('#000000', 0.32), 25)));
  brush.canvas.drawRRect(paper, brush.fill('#ffffff'));
  for (const job of jobs) job();
  foot(brush, width, height, 40);
  return { width, height };
}

/** O desenho do esporte aceso, em cima do modelo Neon. Devolve a altura e o espaço até os números. */
function neonFigure({ brush, content, kit, color }: Job, middle: number): { height: number; gap: number } {
  const { modality, shape, numbers } = content;
  if (modality === 'run' && shape.length > 0) {
    const w = 800;
    const t = 17;
    const scale = w / ROUTE.width;
    const { start, end } = routeDots(shape);
    brush.at(middle - w / 2, 0, scale, () => {
      brush.tube(shape.map(pathOf), color, t / scale);
      for (const [[x, y], inside] of [[start, '#ffffff'], [end, color]] as const) {
        const radius = (t * 1.15) / scale;
        brush.canvas.drawCircle(x, y, radius, brush.blurred(brush.fill(color), t / scale));
        brush.canvas.drawCircle(x, y, radius, brush.fill('#ffffff'));
        brush.canvas.drawCircle(x, y, radius - (t * 0.45) / scale, brush.fill(inside));
      }
    });
    return { height: ROUTE.height * scale, gap: 64 };
  }
  if (modality === 'gym' && kit.body.front && kit.body.back) {
    const height = 720;
    const width = (height * kit.body.front.shape.width()) / kit.body.front.shape.height();
    brush.body(kit.body.front, middle - 35 - width, 0, height, color);
    brush.body(kit.body.back, middle + 35, 0, height, color);
    return { height, gap: 46 };
  }
  if (modality === 'home' && kit.body.front) {
    const w = 640;
    const scale = w / 124;
    brush.at(middle - w / 2 + 2 * scale, -8 * scale, scale, () => brush.tube(HOUSE.map(pathOf), color, 4));
    const height = 530;
    const width = (height * kit.body.front.shape.width()) / kit.body.front.shape.height();
    brush.body(kit.body.front, middle - width / 2, 196, height, color);
    return { height: 754, gap: 56 };
  }
  const { paths, box } = TRACE[modality];
  const w = { run: 620, gym: 620, crossfit: 560, home: 480, sport: 420 }[modality];
  const scale = w / box[2];
  brush.at(middle - w / 2 - box[0] * scale, -box[1] * scale, scale, () => brush.tube(paths.map(pathOf), color, modality === 'gym' ? 3 : 3.8));
  const height = box[3] * scale;
  if (modality === 'crossfit' && numbers[0]) {
    const style = { ...BIG, color: '#ffffff', shadow: true };
    const size = brush.sizeFor(148, 390, (s) => brush.figure(parts(numbers[0].value), { ...style, size: s }).width);
    const value = brush.figure(parts(numbers[0].value), { ...style, size });
    centered(value, middle, 392 + (140 - value.height) / 2);
  }
  return { height, gap: modality === 'crossfit' ? 40 : 64 };
}

function neon(job: Job): Size {
  const { brush, content } = job;
  const width = 900;
  const middle = width / 2;
  const { height, gap } = neonFigure(job, middle);
  let y = height + gap;
  if (content.modality === 'crossfit') {
    // O primeiro número já está dentro do kettlebell.
    const text = content.numbers.slice(1).map((n) => `${n.label} · ${n.value}`).join(' · ');
    if (text) {
      const line = brush.fitted(text, { ...BIG, size: 88, color: '#ffffff', shadow: true }, width, 0.5);
      centered(line, middle, y);
      y += line.height;
    }
  } else y += numbersRow(job, middle, y, width, 112, content.modality === 'run' ? 62 : 80);
  y += 56;
  brush.logo(middle - 350, y, 700, { shadow: true });
  return { width, height: y + brush.logoHeight(700) };
}

function numbers({ brush, content, color, ink }: Job): Size {
  const width = 860;
  const tone = inkOf(ink);
  const shadow = ink === 'white';
  const title = brush.fitted(content.title, { ...LABEL, size: 46, color: tone, shadow }, width, 0.8);
  title.paint(0, 0);
  const top = title.height + 34;
  const left = 54;
  let y = top;
  content.numbers.forEach((n, i) => {
    if (i > 0) y += 26;
    const size = brush.sizeFor(i ? 150 : 188, width - left, (s) => brush.figure(parts(n.value), { ...BIG, size: s, color: tone }).width);
    const value = brush.figure(parts(n.value), { ...BIG, size, color: tone, shadow });
    value.paint(left, y);
    y += value.height + 8;
    const label = brush.text(n.label, { ...LABEL, size: 42, color: tone, shadow });
    label.paint(left, y);
    y += label.height;
  });
  if (y > top) brush.tube([pathOf(`M7 ${top + 8}V${y - 8}`)], color, 13);
  y += 64;
  brush.logo(0, y, 640, { shadow, light: !shadow, left: true });
  return { width, height: y + brush.logoHeight(640) };
}

function card({ brush, content, color }: Job): Size {
  const W = 860;
  const H = 585;
  const ears = 58;
  const dark = '#0b0c0d';
  const { canvas } = brush;
  /** O cartão fica torto: a caixa dele cresce um pouco para os lados. */
  const width = 904;
  const height = 704;
  const side = 54;
  const inner = W - side * 2;
  const { numbers, modality } = content;

  const ear = Skia.PathBuilder.Make().addPath(pathOf(EARS[modality])).setFillType(FillType.EvenOdd).build();
  const paper = brush.box(0, 0, W, H, 52);
  const wanted = { run: 98, gym: 122, crossfit: 166, home: 122, sport: 122 }[modality];
  const gap = numbers.length < 3 ? 90 : 36;
  const columns = (size: number) =>
    numbers.map((n) => {
      const value = brush.figure(parts(n.value), { ...BIG, size, color: dark });
      const label = brush.text(n.label, { ...LABEL, size: 38, color: dark });
      return { value, label, width: Math.max(value.width, label.width) };
    });
  const total = (all: { width: number }[]) => all.reduce((sum, c) => sum + c.width, 0);
  const shown = columns(brush.sizeFor(wanted, inner - gap * (numbers.length - 1), (s) => total(columns(s))));

  canvas.save();
  canvas.translate(width / 2, height / 2);
  canvas.rotate(-4, 0, 0);
  canvas.translate(-W / 2, -(H + ears) / 2 + ears);
  const outline = (paint: ReturnType<typeof brush.fill>) => {
    brush.at(64, -ears, 2.9, () => canvas.drawPath(ear, paint));
    canvas.drawRRect(paper, paint);
  };
  brush.at(0, 22, 1, () => outline(brush.blurred(brush.fill('#000000', 0.45), 17)));
  outline(brush.fill(color));
  const light = brush.fill(color);
  light.setShader(Skia.Shader.MakeLinearGradient(vec(W / 2 - 60, 0), vec(W / 2, H * 0.45), [Skia.Color(mix(color, '#ffffff', 0.14)), Skia.Color(color)], null, TileMode.Clamp));
  canvas.drawRRect(paper, light);
  brush.clipped(paper, () => {
    // 470 de largura para um desenho de 188, no canto de cima.
    const scale = 2.5;
    const layer = brush.fill(dark, 0.12);
    canvas.saveLayer(layer);
    brush.at(W + 50 - 470 + 34 * scale, -20 + (470 - 350) / 2 + 10 * scale, scale, () => {
      for (const { d, width: line } of MARK[modality]) canvas.drawPath(pathOf(d), brush.stroke(dark, line));
    });
    canvas.restore();
  });
  foot(brush, W, H, 52);
  brush.fitted(content.title, { ...LABEL, size: 46, color: dark }, inner, 0.8).paint(side, 46);
  const spread = numbers.length < 3 ? gap : (inner - total(shown)) / (numbers.length - 1);
  let x = side;
  for (const c of shown) {
    c.value.paint(x, 150);
    c.label.paint(x, 150 + c.value.height + 12);
    x += c.width + spread;
  }
  canvas.restore();
  return { width, height };
}

function frame(job: Job): Size {
  const { brush, content, color } = job;
  const w = 940;
  const h = 1290;
  const r = 90;
  const middle = w / 2;
  const open = brush.mark === 'icon' ? 158 : 345;
  const title = brush.fitted(content.title, { ...LABEL, size: 48, color: '#ffffff', shadow: true }, 660, 0.8);
  const gap = Math.max(180, title.width / 2 + 56);
  brush.tube(
    [
      pathOf(`M${middle + open} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${middle + gap}`),
      pathOf(`M${middle - open} 0H${r}Q0 0 0 ${r}V${h - r}Q0 ${h} ${r} ${h}H${middle - gap}`),
    ],
    color,
    15,
  );
  brush.logo(middle - 310, -brush.logoHeight(620) / 2, 620, { shadow: true });
  centered(title, middle, h - title.height / 2);
  const size = { run: 112, gym: 128, crossfit: 168, home: 128, sport: 128 }[content.modality];
  const space = { run: 46, gym: 84, crossfit: 110, home: 84, sport: 84 }[content.modality];
  // Só a altura importa aqui: a linha fica apoiada na base da moldura.
  numbersRow(job, middle, h - 100 - size * 1.45, w - 120, size, space);
  return { width: w, height: h };
}

const MODELS: Record<ShareModel, (job: Job) => Size> = { list, clean, band, summary, neon, numbers, card, frame };

/** De que lado o manequim aparece no modelo Neon. Sem músculo conhecido, entra o traço do esporte. */
export const sidesOf = (modality: WorkoutModality, muscles: number): Side[] => (muscles === 0 ? [] : modality === 'gym' ? ['front', 'back'] : modality === 'home' ? ['front'] : []);

export function drawModel(model: ShareModel, content: ShareContent, ink: Ink, kit: Kit, mark: Mark): Drawn {
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(-FRAME.width, -FRAME.height, FRAME.width * 3, FRAME.height * 3));
  const color = content.sport ? SPORT_COLORS.dark[content.sport] : MODALITY_COLORS.dark[content.modality];
  const { width, height } = MODELS[model]({ brush: createBrush(canvas, kit, mark), content, kit, color, ink });
  const picture = recorder.finishRecordingAsPicture();
  const bleed = model === 'neon' || model === 'frame' ? BLEED * 1.5 : BLEED;
  return {
    picture, width, height, bleed,
    x: (FRAME.width - width) / 2,
    y: model === 'frame' ? 270 : FRAME.height - BOTTOM[model] - height,
  };
}

