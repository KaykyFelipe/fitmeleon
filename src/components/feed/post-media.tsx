import { Image } from 'expo-image';
import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { RoutePhoto } from '@/components/map/route-photo';
import { Pressable } from '@/components/pressable';
import { PHOTO_GAP, TALLEST, wholePhotos } from '@/feed/photo-size';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { mix, TIME, useTheme } from '@/theme';
import type { Frame } from '@/components/hold/lift';

type Picture = { url: string; width: number; height: number };
type Tapped = (run?: () => void) => (() => void) | undefined;
type Props = {
  /** O quadro na tela: ele pode ser mais estreito que o post. */
  box?: RefObject<ComponentRef<typeof View> | null>;
  route: string[];
  photos: Picture[];
  color: string;
  /** Largura já conhecida: a cópia levantada da lista nasce pronta. */
  width?: number;
  tapped?: Tapped;
  /** Abre a foto tocada na tela inteira, saindo de onde ela está. */
  onPhoto?: (index: number, from: Frame) => void;
  /** A foto aberta sai do lugar: fica o espaço vazio até ela voltar. */
  away?: number | null;
};

const MAP_RATIO = 1.8;
export const RADIUS = 15;

/** O quadro do post: a foto inteira, sem nada por cima, ou o mapa do percurso. */
export function PostMedia({ box, route, photos, color, width: known = 0, tapped, onPhoto, away = null }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(known);
  const tallest = useWindowDimensions().height * TALLEST;
  if (photos.length === 0 && route.length === 0) return null;
  const sizes = width > 0 ? wholePhotos(photos, width, tallest, PHOTO_GAP) : [];
  const height = sizes[0]?.height ?? Math.round(width / MAP_RATIO);
  // Foto estreita, quadro estreito: segurar, apertar e os cantos redondos seguem a foto, e não a coluna.
  const wide = sizes.length > 0 ? sizes.reduce((all, s) => all + s.width, PHOTO_GAP * (sizes.length - 1)) : '100%';
  // Atrás de foto não vai cor: ela apareceria na beirada ao apertar, e piscaria na cópia que ainda não carregou.
  const ground = photos.length > 0 ? (known > 0 ? 'transparent' : colors.card) : mix(color, colors.background, 0.86);
  return (
    <View style={styles.room} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View ref={box} style={[styles.frame, { backgroundColor: ground, width: wide, height: height || 180 }]} collapsable={false}>
        {photos.length > 0
          ? photos.map((p, i) => (
              <Thumb key={p.url} url={p.url} width={sizes[i]?.width} still={known > 0} away={away === i} tapped={tapped} label={photos.length > 1 ? `Foto ${i + 1} do post` : 'Foto do post'} onOpen={(from) => onPhoto?.(i, from)} />
            ))
          : width > 0 && <RoutePhoto still={known > 0} route={route} color={color} width={width} height={height} />}
      </View>
    </View>
  );
}

type ThumbProps = {
  url: string;
  /** Antes de saber a largura do post, elas dividem o quadro. */
  width: number | undefined;
  label: string;
  /** Cópia de uma foto que já está na tela: aparece pronta, sem clarear. */
  still: boolean;
  away: boolean;
  /** Descarta o toque de quem segurou e soltou. */
  tapped?: Tapped;
  onOpen: (from: Frame) => void;
};

/** Uma foto do post. Tocar abre ela, e não o post. Quem cuida de segurar é `Held`. */
function Thumb({ url, width, label, still, away, tapped = (run) => run, onOpen }: ThumbProps) {
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const press = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ scale: 1 - press.get() * 0.04 }] }));
  const open = () =>
    box.current?.measureInWindow((x, y, width, height) => {
      haptic.tap();
      press.set(0);
      onOpen({ x, y, width, height });
    });
  return (
    <View ref={box} style={width === undefined ? styles.fill : { width }} collapsable={false}>
      <Pressable
        style={styles.fill}
        onPress={() => tapped(open)?.()}
        onPressIn={() => !reduce && press.set(withTiming(1, { duration: TIME.touch }))}
        onPressOut={() => press.set(withTiming(0, { duration: TIME.fade }))}
        accessibilityRole="imagebutton"
        accessibilityLabel={label}
        accessibilityHint="Abre a foto na tela inteira">
        <Animated.View style={[styles.fill, sink, away && styles.away]}>
          <Image source={url} style={styles.fill} contentFit="cover" transition={still ? 0 : 200} cachePolicy="memory-disk" />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  away: { opacity: 0 },
  room: { width: '100%' },
  frame: { borderRadius: RADIUS, overflow: 'hidden', flexDirection: 'row', gap: PHOTO_GAP },
});
