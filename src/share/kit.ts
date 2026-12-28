import { loadData, Skia, type SkImage, type SkTypeface } from '@shopify/react-native-skia';

import { fontAssets, fonts } from '@/theme';
import { BODY_ART } from '@/workouts/body-art';
import type { Muscle, Side } from '@/workouts/muscles';

/** As fontes, as logos e o manequim que o desenho usa. */

export type Face = 'title' | 'titleMedium' | 'bodySemiBold' | 'bodyMedium';
export type Logo = 'white' | 'black' | 'neon';
export type BodyArt = { shape: SkImage; relief: SkImage; lit: { image: SkImage; level: number }[] };
export type Kit = { faces: Record<Face, SkTypeface>; logos: Record<Logo, SkImage>; body: Partial<Record<Side, BodyArt>> };

const LOGOS: Record<Logo, number> = {
  white: require('@/assets/brand/fitmeleon-logotipo-branco.png'),
  black: require('@/assets/brand/fitmeleon-logotipo.png'),
  neon: require('@/assets/brand/fitmeleon-logotipo-neon.png'),
};

const must = <T>(value: T | null): T => {
  if (value === null) throw new Error('não deu para abrir uma peça do desenho');
  return value;
};
const image = async (source: number) => must(await loadData(source, (data) => Skia.Image.MakeImageFromEncoded(data)));
const face = async (name: Face) => must(await loadData(fontAssets[fonts[name]], (data) => Skia.Typeface.MakeFreeTypeFaceFromData(data)));

let base: Promise<Pick<Kit, 'faces' | 'logos'>> | null = null;

async function loadBase() {
  const [title, titleMedium, bodySemiBold, bodyMedium, white, black, neon] = await Promise.all([
    face('title'), face('titleMedium'), face('bodySemiBold'), face('bodyMedium'), image(LOGOS.white), image(LOGOS.black), image(LOGOS.neon),
  ]);
  return { faces: { title, titleMedium, bodySemiBold, bodyMedium }, logos: { white, black, neon } };
}

async function loadBody(side: Side, muscles: Map<Muscle, number>): Promise<BodyArt> {
  const art = BODY_ART[side];
  const worked = [...muscles].filter(([m]) => art.muscles[m] !== undefined);
  const [shape, relief, ...lit] = await Promise.all([image(art.shape), image(art.relief), ...worked.map(([m]) => image(art.muscles[m]!))]);
  return { shape, relief, lit: lit.map((picture, i) => ({ image: picture, level: worked[i][1] })) };
}

/** Só carrega os músculos que o treino usou. */
export async function loadKit(sides: Side[], muscles: Map<Muscle, number>): Promise<Kit> {
  base ??= loadBase();
  // Uma falha não pode ficar guardada: abrir a tela de novo tenta outra vez.
  base.catch(() => (base = null));
  const [ready, bodies] = await Promise.all([base, Promise.all(sides.map((side) => loadBody(side, muscles)))]);
  return { ...ready, body: Object.fromEntries(sides.map((side, i) => [side, bodies[i]])) };
}
