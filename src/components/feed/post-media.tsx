import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { RoutePhoto } from '@/components/map/route-photo';
import { colors, mix } from '@/theme';

type Picture = { url: string; width: number; height: number };
type Props = { route: string[]; photos: Picture[]; color: string };

const MAP_RATIO = 1.8;

/** O quadro do post: a foto inteira, sem nada por cima, ou o mapa do percurso. */
export function PostMedia({ route, photos, color }: Props) {
  const [width, setWidth] = useState(0);
  if (photos.length === 0 && route.length === 0) return null;
  // De retrato 4:5 a paisagem 16:10: foto muito comprida não toma a tela inteira.
  const ratio = photos.length > 1 ? 1.25 : photos[0] ? Math.min(1.6, Math.max(0.8, photos[0].width / photos[0].height)) : MAP_RATIO;
  const height = Math.round(width / ratio);
  return (
    <View style={[styles.frame, { backgroundColor: mix(color, colors.background, 0.86), height: height || 180 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {photos.length > 0
        ? photos.map((p, i) => (
            <Image key={p.url} source={p.url} style={styles.photo} contentFit="cover" transition={200} accessibilityLabel={photos.length > 1 ? `Foto ${i + 1} do post` : 'Foto do post'} />
          ))
        : width > 0 && <RoutePhoto route={route} color={color} width={width} height={height} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 18, overflow: 'hidden', flexDirection: 'row', gap: 3 },
  photo: { flex: 1 },
});
