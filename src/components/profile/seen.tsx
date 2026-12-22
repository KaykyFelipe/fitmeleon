import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

/** Avisa quem está na tela a cada rolagem. */
export function createScrollSignal() {
  const listeners = new Set<() => void>();
  return {
    emit: () => listeners.forEach((l) => l()),
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

export const ScrollSignal = createContext<ReturnType<typeof createScrollSignal> | null>(null);

type Props = { style?: StyleProp<ViewStyle>; children: (seen: boolean) => ReactNode };

/** Diz `true` quando a parte de cima do conteúdo aparece na tela, para a animação começar só quando dá para ver. */
export function WhenSeen({ style, children }: Props) {
  const signal = useContext(ScrollSignal);
  const { height } = useWindowDimensions();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (seen) return;
    const check = () =>
      ref.current?.measureInWindow((_x, y, _w, h) => {
        // Desconta a barra inferior, que cobre o fim da tela.
        if (h > 0 && y + Math.min(h, 90) < height - 90) setSeen(true);
      });
    const timer = setTimeout(check, 250);
    const stop = signal?.subscribe(check);
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, [height, seen, signal]);

  return (
    <View ref={ref} style={style} collapsable={false}>
      {children(seen)}
    </View>
  );
}
