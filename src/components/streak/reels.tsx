import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { reels } from '@/profile/streak-spark';
import { fonts, SHOW } from '@/theme';
import { both, part } from './pace';

/** Largura da tinta de cada algarismo da Space Grotesk, em partes do tamanho. A letra ocupa mais que isso, e o "1", torto para a esquerda. */
const INK = [0.548, 0.374, 0.514, 0.534, 0.588, 0.528, 0.528, 0.504, 0.544, 0.528];
const ONE = 0.027;
/** Espaço entre dois algarismos e altura da roda. */
const TRACK = 0.075;
const WINDOW = 0.72;
export const WHEEL = 1.16;

function Reel({ digits, size, color, clock, late }: { digits: string[]; size: number; color: string; clock: SharedValue<number>; late: number }) {
  const tall = Math.round(size * WHEEL);
  const last = digits.length - 1;
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: -tall * last * both(part(clock.get(), SHOW.roll + late, SHOW.rolled + late)) }] }));
  // A janela da roda é folgada, para não cortar os algarismos largos que passam. Na conta da linha entra só a tinta do que fica.
  const side = ((INK[Number(digits[last])] + TRACK - WINDOW) * size) / 2;
  return (
    <View style={{ height: tall, width: size * WINDOW, marginHorizontal: side, overflow: 'hidden' }}>
      <Animated.View style={roll}>
        {digits.map((d, i) => (
          <Text
            key={i} maxFontSizeMultiplier={1}
            style={[styles.digit, { fontSize: size, lineHeight: tall, height: tall, color, transform: [{ translateX: d === '1' ? size * ONE : 0 }] }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/** O número de semanas em rodas, como um contador antigo. A das unidades dá uma volta a mais. */
export function Reels({ from, to, size, color, clock }: { from: number; to: number; size: number; color: string; clock: SharedValue<number> }) {
  const wheels = reels(from, to);
  const blank = wheels.length - String(from).length;
  return (
    <View style={styles.row}>
      {wheels.map((w, i) => {
        const turn = from !== to && i === wheels.length - 1 ? 10 : 0;
        const steps = w.from === w.to && !turn ? 0 : ((w.to - w.from + 10) % 10) + turn;
        const digits = Array.from({ length: steps + 1 }, (_, n) => (n === 0 && i < blank ? '' : String((w.from + n) % 10)));
        return <Reel key={i} digits={digits} size={size} color={color} clock={clock} late={(wheels.length - 1 - i) * 90} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  digit: { fontFamily: fonts.title, textAlign: 'center', includeFontPadding: false },
});
