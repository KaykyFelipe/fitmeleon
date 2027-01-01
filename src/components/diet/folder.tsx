import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

import type { MealKind } from '@/nutrition/diet';
import type { Item } from '@/nutrition/foods';
import { fonts, useTheme } from '@/theme';
import { artOf, FoodArt } from './art';

/** A orelha tem a forma da refeição: xícara, tampa de prato, maçã, halter, garfo e faca ou lua. */
const CUP = 'M8 26V9Q8 6 11 6H61Q64 6 64 9V10H74Q86 10 86 20V26H77V21Q77 18 72 18H64V26Z';
const BELL = 'M10 26V0H15V13H20V0H25V13H30V0H35V26ZM52 26V13C52 3 64 -2 78 -1V26Z';
const BAR = 'M0 26V10Q0 7 3 7H6Q9 7 9 10V26ZM11 26V3Q11 0 14 0H21Q24 0 24 3V26ZM24 9H70V15H24ZM70 26V3Q70 0 73 0H80Q83 0 83 3V26ZM85 26V10Q85 7 88 7H91Q94 7 94 10V26Z';
export const EAR: Record<MealKind, string> = {
  cafe: CUP,
  almoco: 'M4 26C6 12 24 6 42 5.6V4Q42 0 47 0T52 4V5.6C70 6 88 12 90 26Z',
  lanche: 'M10 26C10 10 24 5 40 9Q45 10.5 50 9C66 5 80 10 82 26ZM46 7C46 0 52 -4 62 -4C62 3 56 8 46 7Z',
  pre_treino: BAR,
  pos_treino: BAR,
  jantar: BELL,
  ceia: 'M22 26C20 10 32 0 50 -1C42 6 41 16 49 22C57 28 68 25 73 18C74 21 74 24 73 26Z',
};
export const EAR_WIDTH = 94;
const MARK = {
  cafe: 'coffee', almoco: 'room-service', lanche: 'food-apple', pre_treino: 'dumbbell', pos_treino: 'dumbbell', jantar: 'silverware-fork-knife', ceia: 'moon-waning-crescent',
} as const satisfies Record<MealKind, string>;
/** O símbolo da refeição, inteiro. A orelha é só a metade de cima dele: fora da pasta, parece cortada. */
export const MealMark = ({ kind, color, size }: { kind: MealKind; color: string; size: number }) => <MaterialCommunityIcons name={MARK[kind]} size={size} color={color} aria-hidden />;
/** Espaço em cima, para a orelha não ser cortada no Android. */
const ROOM = 6;
const BODY = 20;
const RADIUS = 18;

/** Da frente para trás, do laranja ao vermelho. Escurecer o laranja daria marrom. */
export const FACE = ['#ff9d2e', '#ff8327', '#fb6a23', '#ea5320'];
export const BACK = ['#f08a1c', '#ec6d1c', '#e2551c', '#cf431b'];
/** Preto nos dois modos: é o que se lê em cima do laranja. */
export const INK = '#0b0c0d';

type Props = {
  name: string;
  kind: MealKind;
  time: string;
  /** "2 opções", na pasta da frente. */
  meta: string;
  width: number;
  height: number;
  /** Lugar na pilha: 0 é a da frente. */
  depth: number;
  side: 0 | 1 | 2;
  /** O que ela comeu ou, antes disso, o que tem para comer: aparece na pasta. */
  foods: Item[];
  /** Já comeu. */
  done: boolean;
  /** Espaço livre à direita do texto. */
  gap?: number;
};

/** A parte da pasta da frente em que a comida aparece, e o lugar de cada recorte: x, y, tamanho e giro. Nada fica por cima dela. */
const COLLAGE = 166;
const SPOTS: [number, number, number, number][] = [[0, 46, 82, -7], [56, 2, 72, 6], [86, 62, 68, -4], [114, 12, 48, 10], [22, 8, 42, -10]];

/** A pasta de uma refeição. */
export function MealFolder({ name, kind, time, meta, foods, width, height, depth, side, done, gap = 0 }: Props) {
  const { shadow } = useTheme();
  const at = Math.min(depth, FACE.length - 1);
  const front = depth === 0;
  const room = front && foods.length > 0 ? COLLAGE - 36 : gap;
  const ear = [18, (width - EAR_WIDTH) * 0.64, width - EAR_WIDTH - 18][side];
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height + ROOM} style={styles.back}>
        <G transform={`translate(0 ${ROOM})`}>
          <Path d={EAR[kind]} transform={`translate(${ear} 0)`} fill={BACK[at]} fillRule="evenodd" />
          <Rect y={BODY} width={width} height={height - BODY} rx={RADIUS} fill={BACK[at]} />
          {front && (
            <>
              <Rect x={16} y={25} width={width - 34} height={40} rx={7} fill="#e6ddd0" transform={`rotate(-0.7 ${width / 2} 30)`} />
              <Rect x={13} y={28} width={width - 28} height={40} rx={7} fill="#ffffff" />
            </>
          )}
        </G>
      </Svg>
      <View style={[styles.front, { top: front ? 35 : 31, backgroundColor: FACE[at], boxShadow: `0 -2px 5px ${shadow(0.28)}, inset 0 1px 0 rgba(255, 255, 255, ${front ? 0.45 : 0.2})` }]}>
        {front && (
          <View style={styles.collage} aria-hidden>
            {foods.slice(0, SPOTS.length).map((item, i) => {
              const [x, y, size, turn] = SPOTS[i]!;
              return (
                <View key={i} style={{ position: 'absolute', left: x, top: y, transform: [{ rotate: `${turn}deg` }] }}>
                  <FoodArt art={artOf(item)} size={size} />
                </View>
              );
            })}
          </View>
        )}
        <View style={[styles.line, { marginTop: front ? 14 : 7, marginRight: room }]}>
          <Text style={front ? styles.name : styles.peek} numberOfLines={1} adjustsFontSizeToFit={front} minimumFontScale={0.72} maxFontSizeMultiplier={1.2}>
            {name}
          </Text>
          {done && <MaterialCommunityIcons name="check-bold" size={front ? 19 : 15} color={INK} />}
          {!front && (
            <View style={styles.few} aria-hidden>
              {foods.slice(0, 4).map((item, i) => (
                <View key={i} style={i > 0 && styles.over}>
                  <FoodArt art={artOf(item)} size={27} />
                </View>
              ))}
            </View>
          )}
          {!front && (
            <Text style={styles.time} maxFontSizeMultiplier={1.2}>
              {time}
            </Text>
          )}
        </View>
        {front && (
          <Text style={[styles.meta, { marginRight: room }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            <Text style={styles.bold}>{time}</Text> · {meta}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { position: 'absolute', left: 0, top: -ROOM },
  front: { position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: RADIUS, paddingHorizontal: 18, overflow: 'hidden' },
  collage: { position: 'absolute', right: 0, top: 0, width: COLLAGE, height: '100%' },
  few: { flexDirection: 'row', marginLeft: 'auto', marginVertical: -4 },
  over: { marginLeft: -9 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: fonts.title, fontSize: 25, lineHeight: 30, letterSpacing: -0.3, flexShrink: 1, color: INK },
  peek: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 21, flexShrink: 1, color: INK },
  time: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 18, color: INK, fontVariant: ['tabular-nums'] },
  meta: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, marginTop: 2, color: INK },
  bold: { fontFamily: fonts.bodySemiBold, fontVariant: ['tabular-nums'] },
});
