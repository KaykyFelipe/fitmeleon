import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Gas, NeonCanvas } from './canvas';
import { useFlow, useLight } from './light';

export type RingValue = { color: string; progress: number };

type Props = { size: number; values: RingValue[]; stroke?: number; gap?: number; on?: boolean; delay?: number; children?: ReactNode };

/** Círculo que começa no alto e segue o relógio. */
const circle = (c: number, r: number) => `M${c} ${c - r}A${r} ${r} 0 1 1 ${c - 0.01} ${c - r}`;

function Arc({ value, path, stroke, on, delay }: { value: RingValue; path: string; stroke: number; on: boolean; delay: number }) {
  const light = useLight(on && value.progress > 0, delay);
  const filled = useFlow(Math.min(1, value.progress), delay);
  return <Gas path={path} color={value.color} stroke={stroke} light={light} filled={filled} halo={0.8} />;
}

/** Um ou mais anéis de progresso, de fora para dentro. */
export function Ring({ size, values, stroke = 5, gap = 9, on = true, delay = 0, children }: Props) {
  return (
    <View style={{ width: size, height: size }}>
      <NeonCanvas box={[0, 0, size, size]} width={size}>
        {() =>
          values.map((value, i) => (
            <Arc key={i} value={value} path={circle(size / 2, size / 2 - stroke / 2 - i * (stroke + gap))} stroke={stroke} on={on} delay={delay + i * 90} />
          ))
        }
      </NeonCanvas>
      <View style={styles.inside}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ inside: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' } });
