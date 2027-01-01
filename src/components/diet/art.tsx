import { Image } from 'expo-image';
import { View } from 'react-native';

import { ART, PACKED } from '@/nutrition/art';
import { BRAND_ART } from '@/nutrition/brand-art';
import { inCollage } from '@/nutrition/diet';
import { foodOf, foodOfItem, isDrink, type Item } from '@/nutrition/foods';

/** A foto de um alimento, recortada como um adesivo. */
export const FoodArt = ({ art, size }: { art: string; size: number }) => <Image source={ART[art] ?? BRAND_ART[art] ?? ART.prato} style={{ width: size, height: size }} contentFit="contain" aria-hidden />;

/** Lugar de cada recorte na colagem, do alimento maior para o menor: a distância do centro e o tamanho, em partes da área, e o giro. */
const SPOTS: [x: number, y: number, size: number, turn: number][][] = [
  [[0, 0, 0.92, -3]],
  [[-0.19, -0.08, 0.66, -6], [0.2, 0.12, 0.6, 5]],
  [[-0.21, -0.16, 0.58, -6], [0.22, -0.1, 0.54, 6], [0, 0.22, 0.56, -3]],
  [[-0.23, -0.18, 0.54, -6], [0.2, -0.2, 0.5, 6], [-0.17, 0.22, 0.5, 5], [0.24, 0.18, 0.48, -5]],
  [[-0.25, -0.2, 0.5, -6], [0.15, -0.25, 0.46, 6], [-0.22, 0.2, 0.46, 5], [0.27, 0.05, 0.44, -5], [0.07, 0.27, 0.44, 7]],
];

/** O que a opção tem, em uma colagem. */
export function Collage({ items, size }: { items: Item[]; size: number }) {
  const foods = inCollage(items, isDrink);
  const spots = SPOTS[Math.max(0, foods.length - 1)]!;
  return (
    <View style={{ width: size, height: size }} aria-hidden>
      {foods.map((item, i) => {
        const art = artOf(item);
        const [x, y, z, turn] = spots[i]!;
        const wide = z * size;
        return (
          <View key={`${art}${i}`} style={{ position: 'absolute', left: size / 2 + x * size - wide / 2, top: size / 2 + y * size - wide / 2, transform: [{ rotate: `${turn}deg` }] }}>
            <FoodArt art={art} size={wide} />
          </View>
        );
      })}
    </View>
  );
}

/** Com a marca escolhida, a embalagem dela, quando existe a foto. */
export const artOf = (item: Item) => {
  const mine = `${item.food}|${item.brand}`;
  return BRAND_ART[mine] ? mine : foodOfItem(item).art;
};

const LOOSE: Record<string, string> = { pao: 'paof', paoI: 'paoa' };
/** O alimento fora da embalagem, para contar as fatias. `null`: só faz sentido no pote. */
export const looseArt = (item: Item): string | null => {
  const { art, units } = foodOfItem(item);
  // O M&M's se conta em punhado e em bolinha: o quadradinho do chocolate em barra não serve.
  if (units[0]?.[0] !== foodOf(item.food)?.units[0]?.[0]) return null;
  return LOOSE[art] ?? (PACKED.has(art) ? null : art);
};
