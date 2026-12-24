import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { RoutePhoto } from '@/components/map/route-photo';
import { mix, useTheme } from '@/theme';
import { PeekPhoto } from './photo-peek';

type Picture = { url: string; width: number; height: number };
type Props = {
  route: string[];
  photos: Picture[];
  color: string;
  /** Largura já conhecida: a cópia levantada da lista nasce pronta. */
  width?: number;
  tapped?: (run?: () => void) => (() => void) | undefined;
};

const MAP_RATIO = 1.8;
export const RADIUS = 15;

/** O quadro do post: a foto inteira, sem nada por cima, ou o mapa do percurso. */
export function PostMedia({ route, photos, color, width: known = 0, tapped }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(known);
  if (photos.length === 0 && route.length === 0) return null;
  // De retrato 4:5 a paisagem 16:10: foto muito comprida não toma a tela inteira.
  const ratio = photos.length > 1 ? 1.25 : photos[0] ? Math.min(1.6, Math.max(0.8, photos[0].width / photos[0].height)) : MAP_RATIO;
  const height = Math.round(width / ratio);
  return (
    <View style={[styles.frame, { backgroundColor: mix(color, colors.background, 0.86), height: height || 180 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {photos.length > 0
        ? photos.map((p, i) => <PeekPhoto key={p.url} still={known > 0} tapped={tapped} photo={p} radius={photos.length > 1 ? 0 : RADIUS} label={photos.length > 1 ? `Foto ${i + 1} do post` : 'Foto do post'} />)
        : width > 0 && <RoutePhoto still={known > 0} route={route} color={color} width={width} height={height} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: RADIUS, overflow: 'hidden', flexDirection: 'row', gap: 3 },
});
