import { Image } from 'expo-image';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHole } from '@/lib/hole';
import { islandSpot, type HoleSpot } from '@/lib/island';
import { useTheme } from '@/theme';

/** Largura dividida pela altura do nome, com a folga do brilho. */
const RATIO = 618 / 100;
const NEON = require('@/assets/brand/fitmeleon-logotipo-neon.png');
const INK = require('@/assets/brand/fitmeleon-logotipo-neon-claro.png');
const FACE = require('@/assets/brand/fitmeleon-rosto.png');

let shown = 0;
const listeners = new Set<() => void>();
const count = (by: number) => {
  shown += by;
  listeners.forEach((l) => l());
};

/** Avisa que a logo está na tela: enquanto estiver, a escondida não repete. */
export function useLogoOnScreen(on: boolean) {
  useEffect(() => {
    if (!on) return;
    count(1);
    return () => count(-1);
  }, [on]);
}

/**
 * A logo atrás da ilha dinâmica do iPhone, ou do furo da câmera no Android. A olho nu, o próprio aparelho tapa. No print, que mostra
 * o que o app desenhou ali, ela aparece. `over`: em uma tela que cobre a de baixo inteira, a logo de lá não conta.
 */
export function HiddenLogo({ over = false }: { over?: boolean }) {
  const visible = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => shown > 0,
    () => true,
  );
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const hole = useHole();
  const { dark } = useTheme();
  const island = Platform.OS === 'ios' ? islandSpot(width, insets.top) : null;
  const spot: HoleSpot | null = hole ?? (island && { ...island, words: true });
  if (!spot || (visible && !over)) return null;
  const height = spot.words ? spot.width / RATIO : spot.width;
  return (
    <View style={styles.layer} aria-hidden>
      <Image
        source={!spot.words ? FACE : dark || over ? NEON : INK} contentFit="contain"
        style={{ position: 'absolute', left: spot.x - spot.width / 2, top: spot.y - height / 2, width: spot.width, height }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ layer: { ...StyleSheet.absoluteFill, pointerEvents: 'none' } });
