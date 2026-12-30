import { Group, Image, Paragraph, Path, Skia, TextAlign, type SkImage, type SkTypefaceFontProvider } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import type { Size, Spot } from '@/media/crop';
import type { Stroke, TextMark } from '@/media/edit';

/** O texto que está sendo mexido agora, com o quanto ele já andou, cresceu e girou. */
export type Moving = { id: string; x: number; y: number; scale: number; turn: number } | null;

/** O texto já medido. A letra que a fonte não tem, como um emoji, vem da fonte do celular. */
export function measure(mark: TextMark, faces: SkTypefaceFontProvider) {
  const paragraph = Skia.ParagraphBuilder.Make({ textAlign: TextAlign.Center }, faces)
    .pushStyle({ color: Skia.Color(mark.color), fontFamilies: [mark.font], fontSize: mark.size, heightMultiplier: 1.12, halfLeading: true })
    .addText(mark.text)
    .pop()
    .build();
  paragraph.layout(mark.room);
  const width = Math.min(mark.room, Math.ceil(paragraph.getLongestLine()) + 2);
  paragraph.layout(width);
  return { paragraph, width, height: paragraph.getHeight() };
}
export const spotOf = (mark: TextMark, faces: SkTypefaceFontProvider): Spot => {
  const { width, height } = measure(mark, faces);
  return { id: mark.id, x: mark.x, y: mark.y, width, height, turn: mark.turn };
};

const RAD = Math.PI / 180;

function Still({ mark, faces }: { mark: TextMark; faces: SkTypefaceFontProvider }) {
  const { paragraph, width, height } = measure(mark, faces);
  return (
    <Group transform={[{ translateX: mark.x }, { translateY: mark.y }, { rotate: mark.turn * RAD }]}>
      <Paragraph paragraph={paragraph} x={-width / 2} y={-height / 2} width={width} />
    </Group>
  );
}

function Live({ mark, faces, moving }: { mark: TextMark; faces: SkTypefaceFontProvider; moving: SharedValue<Moving> }) {
  const { id, x, y, turn } = mark;
  const { paragraph, width, height } = useMemo(() => measure(mark, faces), [faces, mark]);
  const transform = useDerivedValue(() => {
    const m = moving.get();
    const now = m?.id === id ? m : null;
    return [{ translateX: x + (now?.x ?? 0) }, { translateY: y + (now?.y ?? 0) }, { rotate: ((turn + (now?.turn ?? 0)) * Math.PI) / 180 }, { scale: now?.scale ?? 1 }];
  });
  return (
    <Group transform={transform}>
      <Paragraph paragraph={paragraph} x={-width / 2} y={-height / 2} width={width} />
    </Group>
  );
}

type Props = {
  image: SkImage;
  size: Size;
  strokes: Stroke[];
  texts: TextMark[];
  faces: SkTypefaceFontProvider | null;
  moving?: SharedValue<Moving>;
  /** O traço que o dedo está fazendo. */
  drawing?: { d: SharedValue<string>; color: string; width: number; erase: boolean };
  /** O texto que está aberto para escrever some da foto. */
  hidden?: string | null;
};

/** A foto com os desenhos e os textos, nas medidas dela. A mesma cena aparece na tela e vira o arquivo que sobe. */
export function PhotoScene({ image, size, strokes, texts, faces, moving, drawing, hidden }: Props) {
  const line = { style: 'stroke', strokeCap: 'round', strokeJoin: 'round' } as const;
  return (
    <Group>
      <Image image={image} x={0} y={0} width={size.width} height={size.height} fit="fill" />
      {(strokes.length > 0 || drawing) && (
        // Em uma camada só dele, a borracha apaga o desenho e não a foto.
        <Group layer>
          {strokes.map((s) => (
            <Path key={s.id} path={s.d} {...line} color={s.color} strokeWidth={s.width} blendMode={s.erase ? 'clear' : 'srcOver'} />
          ))}
          {drawing && <Path path={drawing.d} {...line} color={drawing.color} strokeWidth={drawing.width} blendMode={drawing.erase ? 'clear' : 'srcOver'} />}
        </Group>
      )}
      {faces &&
        texts.map((mark) =>
          mark.id === hidden ? null : moving ? <Live key={mark.id} mark={mark} faces={faces} moving={moving} /> : <Still key={mark.id} mark={mark} faces={faces} />,
        )}
    </Group>
  );
}
