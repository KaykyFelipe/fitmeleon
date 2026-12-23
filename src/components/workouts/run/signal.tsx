import { StyleSheet, View } from 'react-native';

import type { Signal } from '@/workouts/run';

const BARS = [5, 8, 11, 14];
const LEVEL: Record<Signal, number> = { searching: 0, weak: 1, good: 3, strong: 4 };

/** Quatro barrinhas do sinal. O texto ao lado diz o mesmo em palavras. */
export function SignalBars({ signal, color }: { signal: Signal; color: string }) {
  return (
    <View style={styles.row} aria-hidden>
      {BARS.map((height, i) => (
        <View key={height} style={[styles.bar, { height, backgroundColor: color, opacity: i < LEVEL[signal] ? 1 : 0.28 }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 1.5 },
  bar: { width: 3, borderRadius: 1.5 },
});
