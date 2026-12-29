import { Path } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { Gas, NeonCanvas, useFlow, useLight } from '@/components/neon';
import { useReduceMotion } from '@/lib/motion';

export type Wire = { path: string; color: string; on: boolean };

const RUN_MS = 2600;

/** Um cabo. Ligado, a luz corre do aplicativo até o camaleão. */
function Cable({ path, color, on, moving }: Wire & { moving: boolean }) {
  const light = useLight(on);
  const filled = useFlow(on ? 1 : 0, 0, 600);
  const lap = useSharedValue(0);
  const runs = on && moving;
  useEffect(() => {
    if (!runs) return;
    lap.set(0);
    lap.set(withDelay(700, withRepeat(withTiming(1, { duration: RUN_MS, easing: Easing.linear }), -1)));
    return () => cancelAnimation(lap);
  }, [lap, runs]);
  // Metade da volta é o caminho; a outra é a pausa.
  const end = useDerivedValue(() => Math.min(1, lap.get() * 1.9));
  const start = useDerivedValue(() => Math.max(0, end.get() - 0.09));
  const spark = useDerivedValue(() => (lap.get() > 0 && end.get() < 1 ? 0.95 : 0));
  return (
    <>
      <Gas path={path} color={color} stroke={5.5} light={light} filled={filled} />
      {runs && <Path path={path} style="stroke" strokeCap="round" strokeWidth={4.5} color="#ffffff" start={start} end={end} opacity={spark} />}
    </>
  );
}

/** Os cabos entre o celular, o camaleão e cada aplicativo. */
export function Wires({ wires, width, height }: { wires: Wire[]; width: number; height: number }) {
  const reduce = useReduceMotion();
  // Lido aqui fora: dentro do desenho não há navegação.
  const focused = useIsFocused();
  return (
    <NeonCanvas box={[0, 0, width, height]} width={width}>
      {() => wires.map((w) => <Cable key={w.path} {...w} moving={focused && !reduce} />)}
    </NeonCanvas>
  );
}
