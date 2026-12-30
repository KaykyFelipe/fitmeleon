import {
  BlendMode, BlurStyle, ClipOp, FilterMode, MipmapMode, PaintStyle, Skia, StrokeCap, StrokeJoin,
  type SkCanvas, type SkFont, type SkImage, type SkPaint, type SkPath,
} from '@shopify/react-native-skia';

import { mix } from '@/theme';
import { FLESH } from '@/components/workouts/body-map';
import type { BodyArt, Face, Kit, Mark } from './kit';

/** As ferramentas de desenho dos modelos. As medidas são de um quadro de 1080 de largura. */

export type Ink = 'white' | 'black';
const HEX: Record<Ink, string> = { white: '#ffffff', black: '#0b0c0d' };

type TextStyle = {
  face: Face;
  size: number;
  color: string;
  /** Altura da linha, em vezes o tamanho da letra. Sem isso, a da própria fonte. */
  line?: number;
  /** Espaço entre letras, em vezes o tamanho. */
  track?: number;
  /** Sombra em volta, para ler em cima de qualquer foto. */
  shadow?: boolean;
};
/** Um texto medido, pronto para pintar. `y` é o alto da linha. */
export type Block = { width: number; height: number; paint: (x: number, y: number) => void };

const SHADOWS = [
  { y: 0, sigma: 23, alpha: 0.55 },
  { y: 3, sigma: 7, alpha: 0.55 },
  { y: 1, sigma: 1.5, alpha: 0.6 },
];

/**
 * O desenho de cada marca, sem o brilho, e quanto ele passa em volta: a imagem tem os dois. `x` e `y`: onde o desenho começa na imagem.
 * `part`: o ícone é alto, e ocupa só esta parte da largura que o nome teria.
 */
const MARKS: Record<Mark, { x: number; y: number; width: number; height: number; sheet: [number, number]; part: number }> = {
  name: { x: 30, y: 30, width: 2000, height: 273, sheet: [2060, 333], part: 1 },
  icon: { x: 24, y: 91, width: 288, height: 160, sheet: [336, 336], part: 0.36 },
};

export const inkOf = (ink: Ink) => HEX[ink];

export function createBrush(canvas: SkCanvas, kit: Kit, mark: Mark) {
  const fontsBySize = new Map<string, SkFont>();
  const fontOf = (face: Face, size: number) => {
    const key = `${face}/${size}`;
    const known = fontsBySize.get(key);
    if (known) return known;
    const font = Skia.Font(kit.faces[face], size);
    font.setSubpixel(true);
    fontsBySize.set(key, font);
    return font;
  };

  const fill = (color: string, alpha = 1): SkPaint => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setColor(Skia.Color(color));
    paint.setAlphaf(alpha);
    return paint;
  };
  const stroke = (color: string, width: number, alpha = 1): SkPaint => {
    const paint = fill(color, alpha);
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(width);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    return paint;
  };
  const blurred = (paint: SkPaint, sigma: number): SkPaint => {
    paint.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, sigma, true));
    return paint;
  };

  /** Letra que a fonte não tem, como um emoji no nome do treino, sai do texto em vez de virar um quadrado. */
  const glyphsOf = (text: string, font: SkFont) => font.getGlyphIDs(text).filter((id) => id !== 0);

  function text(value: string, { face, size, color, line, track = 0, shadow = false }: TextStyle): Block {
    const font = fontOf(face, size);
    const glyphs = glyphsOf(value, font);
    const widths = glyphs.length > 0 ? font.getGlyphWidths(glyphs) : [];
    const spots: { x: number; y: number }[] = [];
    let end = 0;
    for (const w of widths) {
      spots.push({ x: end, y: 0 });
      end += w + track * size;
    }
    const { ascent, descent } = font.getMetrics();
    const own = Math.abs(ascent) + Math.abs(descent);
    const height = line === undefined ? own : line * size;
    const base = (height - own) / 2 + Math.abs(ascent);
    return {
      width: Math.max(0, end - (glyphs.length > 0 ? track * size : 0)),
      height,
      paint: (x, y) => {
        if (glyphs.length === 0) return;
        if (shadow) for (const s of SHADOWS) canvas.drawGlyphs(glyphs, spots, x, y + base + s.y, font, blurred(fill('#000000', s.alpha), s.sigma));
        canvas.drawGlyphs(glyphs, spots, x, y + base, font, fill(color));
      },
    };
  }

  /** O texto em uma linha só: primeiro encolhe até `smallest` do tamanho e, se ainda não couber, termina em reticências. */
  function fitted(value: string, style: TextStyle, room: number, smallest = 0.8): Block {
    const full = text(value, style);
    if (full.width <= room) return full;
    const scale = Math.max(smallest, room / full.width);
    const small = { ...style, size: Math.floor(style.size * scale) };
    let letters = [...value];
    let shown = text(value, small);
    while (shown.width > room && letters.length > 1) {
      letters = letters.slice(0, -1);
      shown = text(`${letters.join('').trimEnd()}…`, small);
    }
    return shown;
  }

  /** Número grande com a unidade menor, na mesma linha de base. */
  function figure([main, unit]: [string, string], style: TextStyle): Block {
    const big = text(main, style);
    if (!unit) return big;
    const small = text(unit.trim(), { ...style, size: style.size * 0.5, line: undefined, track: 0 });
    const gap = style.size * (unit.startsWith(' ') ? 0.12 : 0.06);
    const bigFont = fontOf(style.face, style.size).getMetrics();
    const smallFont = fontOf(style.face, style.size * 0.5).getMetrics();
    const drop = (big.height - Math.abs(bigFont.ascent) - Math.abs(bigFont.descent)) / 2 + Math.abs(bigFont.ascent) - Math.abs(smallFont.ascent);
    return {
      width: big.width + gap + small.width,
      height: big.height,
      paint: (x, y) => {
        big.paint(x, y);
        small.paint(x + big.width + gap, y + drop);
      },
    };
  }

  /** O maior tamanho em que tudo cabe em `room`. `measure` devolve a largura para um tamanho. */
  const sizeFor = (size: number, room: number, measure: (size: number) => number) => {
    const width = measure(size);
    return width <= room ? size : Math.floor((size * room) / width);
  };

  /** Guarda a posição da tela, desenha e volta. */
  const at = (x: number, y: number, scale: number, draw: () => void) => {
    canvas.save();
    canvas.translate(x, y);
    canvas.scale(scale, scale);
    draw();
    canvas.restore();
  };

  const picture = (source: SkImage, x: number, y: number, width: number, height: number, paint: SkPaint) =>
    canvas.drawImageRectOptions(source, Skia.XYWHRect(0, 0, source.width(), source.height()), Skia.XYWHRect(x, y, width, height), FilterMode.Linear, MipmapMode.Linear, paint);

  const drawing = MARKS[mark];
  const logoWidth = (width: number) => width * drawing.part;
  const logoHeight = (width: number) => (logoWidth(width) * drawing.height) / drawing.width;
  /** A marca de neon. `width` é a do nome escrito; o ícone fica no meio dela ou, com `left`, no começo. `shadow`: escurece em volta, para ler em cima de qualquer foto. `light`: vai em cima do claro. */
  function logo(x: number, y: number, width: number, { shadow = false, left = false, light = false }: { shadow?: boolean; left?: boolean; light?: boolean } = {}) {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    if (shadow) paint.setImageFilter(Skia.ImageFilter.MakeDropShadow(0, 2, 5, 5, Skia.Color('rgba(0, 0, 0, 0.6)'), null));
    const scale = logoWidth(width) / drawing.width;
    const start = left ? x : x + (width - logoWidth(width)) / 2;
    picture(kit.logos[light && mark === 'icon' ? 'iconOnLight' : mark], start - drawing.x * scale, y - drawing.y * scale, drawing.sheet[0] * scale, drawing.sheet[1] * scale, paint);
  }

  /** Tubo de neon: sombra, halo largo, halo curto, vidro na cor e miolo quase branco. */
  function tube(paths: SkPath[], color: string, t: number) {
    const layers = [
      blurred(stroke('#000000', t * 2, 0.38), t * 1.2),
      blurred(stroke(color, t * 2.1, 0.85), t * 2.6),
      blurred(stroke(color, t * 1.5, 0.95), t * 0.75),
      stroke(mix(color, '#ffffff', 0.12), t),
      stroke(mix(color, '#ffffff', 0.86), t * 0.42),
    ];
    for (const layer of layers) for (const path of paths) canvas.drawPath(path, layer);
  }

  /** Traço simples, com sombra leve quando fica direto na foto. */
  function trace(paths: SkPath[], color: string, width: number, shadow: number) {
    if (shadow > 0) for (const path of paths) canvas.drawPath(path, blurred(stroke('#000000', width, 0.6), shadow));
    for (const path of paths) canvas.drawPath(path, stroke(color, width));
  }

  /** O manequim com os músculos do treino na cor do esporte, aceso por trás. */
  function body(art: BodyArt, x: number, y: number, height: number, color: string) {
    const width = (height * art.shape.width()) / art.shape.height();
    const glow = Skia.ImageFilter.MakeDropShadow(0, 0, height * 0.02, height * 0.02, Skia.Color(`${color}aa`), Skia.ImageFilter.MakeDropShadow(0, 0, height * 0.006, height * 0.006, Skia.Color(color), null));
    const layer = Skia.Paint();
    layer.setImageFilter(Skia.ImageFilter.MakeDropShadow(0, 6, 11, 11, Skia.Color('rgba(0, 0, 0, 0.5)'), glow));
    const tinted = (tint: string, alpha: number) => {
      const paint = Skia.Paint();
      paint.setAlphaf(alpha);
      paint.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color(tint), BlendMode.SrcIn));
      return paint;
    };
    // Só na área do corpo: sem isso, o brilho seria calculado na imagem inteira e levaria segundos.
    canvas.saveLayer(layer, Skia.XYWHRect(x, y, width, height));
    picture(art.shape, x, y, width, height, tinted(FLESH, 1));
    for (const { image, level } of art.lit) picture(image, x, y, width, height, tinted(color, level));
    picture(art.relief, x, y, width, height, Skia.Paint());
    canvas.restore();
    return width;
  }

  const box = (x: number, y: number, width: number, height: number, radius: number) => Skia.RRectXY(Skia.XYWHRect(x, y, width, height), radius, radius);
  const clipped = (area: ReturnType<typeof box>, draw: () => void) => {
    canvas.save();
    canvas.clipRRect(area, ClipOp.Intersect, true);
    draw();
    canvas.restore();
  };

  return { canvas, text, fitted, figure, sizeFor, at, mark, logo, logoWidth, logoHeight, tube, trace, body, box, clipped, fill, stroke, blurred };
}
export type Brush = ReturnType<typeof createBrush>;

export const pathOf = (d: string): SkPath => {
  const path = Skia.Path.MakeFromSVGString(d);
  if (!path) throw new Error('desenho inválido');
  return path;
};
