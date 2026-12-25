import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { reels } from '@/profile/streak-spark';
import { fonts, SHOW, useTheme } from '@/theme';
import { both, part } from './pace';

function Reel({ digits, size, clock, late }: { digits: string[]; size: number; clock: SharedValue<number>; late: number }) {
  const { colors } = useTheme();
  const tall = Math.round(size * 1.16);
  const last = digits.length - 1;
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: -tall * last * both(part(clock.get(), SHOW.roll + late, SHOW.rolled + late)) }] }));
  return (
    <View style={{ height: tall, width: size * 0.64, overflow: 'hidden' }}>
      <Animated.View style={roll}>
        {digits.map((d, i) => (
          <Text key={i} maxFontSizeMultiplier={1} style={[styles.digit, { fontSize: size, lineHeight: tall, height: tall, color: colors.ink }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/** O número de semanas em rodas, como um contador antigo. A das unidades dá uma volta a mais. */
export function Reels({ from, to, size, clock }: { from: number; to: number; size: number; clock: SharedValue<number> }) {
  const wheels = reels(from, to);
  const blank = wheels.length - String(from).length;
  return (
    <View style={styles.row}>
      {wheels.map((w, i) => {
        const turn = from !== to && i === wheels.length - 1 ? 10 : 0;
        const steps = w.from === w.to && !turn ? 0 : ((w.to - w.from + 10) % 10) + turn;
        const digits = Array.from({ length: steps + 1 }, (_, n) => (n === 0 && i < blank ? '' : String((w.from + n) % 10)));
        return <Reel key={i} digits={digits} size={size} clock={clock} late={(wheels.length - 1 - i) * 90} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  digit: { fontFamily: fonts.title, textAlign: 'center', includeFontPadding: false },
});
