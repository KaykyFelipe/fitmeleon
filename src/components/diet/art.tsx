import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ART } from '@/nutrition/art';
import { onPlate } from '@/nutrition/diet';
import { foodOfItem, isDrink, type Item } from '@/nutrition/foods';
import { themed } from '@/theme';

/** O desenho de um alimento, sem prato. */
export const FoodArt = ({ art, size }: { art: string; size: number }) => <Image source={ART[art] ?? ART.prato} style={{ width: size, height: size }} contentFit="contain" aria-hidden />;

/** O alimento em um pires redondo, nas listas. */
export function FoodPic({ art, size = 46 }: { art: string; size?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.dish, { width: size, height: size, borderRadius: size / 2 }]}>
      <FoodArt art={art} size={size * 0.9} />
    </View>
  );
}

/** Lugar de cada alimento no prato, do maior para o menor: a distância do centro e o tamanho, em partes do prato. */
const SPOTS: [x: number, y: number, size: number][][] = [
  [[0, 0, 0.62]],
  [[-0.17, -0.02, 0.48], [0.18, 0.04, 0.46]],
  [[-0.16, -0.13, 0.44], [0.18, -0.08, 0.42], [0, 0.18, 0.42]],
  [[-0.17, -0.14, 0.42], [0.16, -0.15, 0.4], [-0.13, 0.17, 0.39], [0.19, 0.14, 0.35]],
  [[-0.18, -0.13, 0.4], [0.13, -0.19, 0.36], [-0.12, 0.19, 0.36], [0.22, 0.04, 0.32], [0.09, 0.22, 0.29]],
];

/** O prato montado com o que a opção tem. A bebida fica ao lado, quando há espaço. */
export function Plate({ items, size, cup: withCup = false }: { items: Item[]; size: number; cup?: boolean }) {
  const { plate, cup } = onPlate(items, isDrink);
  // Só bebida: ela vai no lugar do prato.
  const foods = plate.length || !cup ? plate : [];
  const spots = SPOTS[Math.max(0, foods.length - 1)]!;
  const middle = size * 0.476;
  return (
    <View style={{ width: size, height: size }} aria-hidden>
      <Image source={ART.prato} style={StyleSheet.absoluteFill} contentFit="contain" />
      {foods.map(({ item, food }, i) => {
        const [x, y, z] = spots[i]!;
        const wide = z * size;
        return (
          <View key={`${item.food}${i}`} style={{ position: 'absolute', left: size / 2 + x * size - wide / 2, top: middle + y * size - wide / 2 }}>
            <FoodArt art={food.art} size={wide} />
          </View>
        );
      })}
      {cup && (withCup || !plate.length) && (
        <View style={plate.length ? { position: 'absolute', left: -size * 0.13, top: -size * 0.05 } : { position: 'absolute', left: size * 0.28, top: middle - size * 0.22 }}>
          <FoodArt art={`cima-${cup.food.art}`} size={size * 0.44} />
        </View>
      )}
    </View>
  );
}

/** Usado também no cadastro de alimento, que não tem desenho próprio. */
export const artOf = (item: Item) => foodOfItem(item).art;

const useStyles = themed(({ colors, dark }) => ({
  dish: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef1f3', borderWidth: dark ? 0 : 1, borderColor: colors.cardBorder, overflow: 'hidden' },
}));
