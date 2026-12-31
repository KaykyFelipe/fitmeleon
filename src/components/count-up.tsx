import { useEffect, useRef, useState } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { useReduceMotion } from '@/lib/motion';
import { TIME } from '@/theme';

type Props = { to: number; format?: (n: number) => string; style?: StyleProp<TextStyle>; /** Até quanto a letra cresce com o tamanho de texto do celular. */ scale?: number };

/** Sobe de 0 até o valor em 0,9 s. Quando o valor muda, anda do que estava até o novo. */
export function CountUp({ to, format = String, style, scale }: Props) {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = Date.now();
    const from = last.current;
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / TIME.count);
      last.current = Math.round(from + (to - from) * (1 - (1 - p) ** 2));
      setValue(last.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduce, to]);
  return (
    <Text style={style} maxFontSizeMultiplier={scale}>
      {format(reduce ? to : value)}
    </Text>
  );
}
