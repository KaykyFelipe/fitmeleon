/** Pincéis e formas simples que o Leon e as paradas usam para desenhar no Skia. Rodam na linha das animações. */
import { BlurStyle, PaintStyle, Skia, StrokeCap, StrokeJoin, type SkPaint, type SkShader } from '@shopify/react-native-skia';

import { clamp01 } from './engine';

/** Pincéis prontos. Criar um por traço, a cada quadro, encheria a memória. */
export type Kit = { fill: SkPaint; line: SkPaint; skin: SkPaint; glow: SkPaint; colors: Record<string, Float32Array>; /** O degradê do corpo. */ rainbow: SkShader | null };

export function newKit(): Kit {
  'worklet';
  const brush = (style: PaintStyle) => {
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    paint.setStyle(style);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Round);
    return paint;
  };
  const glow = brush(PaintStyle.Stroke);
  glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 11, true));
  return { fill: brush(PaintStyle.Fill), line: brush(PaintStyle.Stroke), skin: brush(PaintStyle.Stroke), glow, colors: {}, rainbow: null };
}

export function ink(kit: Kit, color: string): Float32Array {
  'worklet';
  const known = kit.colors[color];
  if (known) return known;
  const made = Skia.Color(color);
  kit.colors[color] = made;
  return made;
}
export function filled(kit: Kit, color: string, opacity = 1): SkPaint {
  'worklet';
  kit.fill.setColor(ink(kit, color));
  kit.fill.setAlphaf(clamp01(opacity));
  return kit.fill;
}
export function lined(kit: Kit, color: string, width: number, opacity = 1): SkPaint {
  'worklet';
  kit.line.setColor(ink(kit, color));
  kit.line.setAlphaf(clamp01(opacity));
  kit.line.setStrokeWidth(width);
  return kit.line;
}
