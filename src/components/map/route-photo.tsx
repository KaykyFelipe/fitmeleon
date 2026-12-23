import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Grid, RouteNeon, ROUTE_RATIO } from '@/components/feed/route-neon';
import { drawing } from '@/feed/post';
import { mapboxStaticUrl } from '@/lib/geo';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { colors, mix } from '@/theme';

type Props = { route: string[]; color: string; width: number; height: number };

/** Imagem do mapa com o percurso do post. Sem token ou sem internet, fica só o desenho em neon. */
export function RoutePhoto({ route, color, width, height }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = MAPBOX_TOKEN ? mapboxStaticUrl(route, MAPBOX_TOKEN, { width, height, color }) : null;
  const small = width < 160;
  const inside = Math.min(width, height * ROUTE_RATIO);
  return (
    <View
      style={[styles.box, { width, height, backgroundColor: mix(color, colors.background, 0.86) }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Mapa do percurso, sem o começo e o fim">
      {url && failed !== url ? (
        <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} onError={() => setFailed(url)} />
      ) : (
        <>
          {!small && <Grid color={color} width={width} height={height} />}
          <RouteNeon shape={drawing(route)} color={color} width={inside} stroke={small ? 3 : 5} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' } });
