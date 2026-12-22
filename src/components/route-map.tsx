import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { downsample, mapboxStaticUrl, type Point } from '@/lib/geo';
import { colors, MODALITIES } from '@/theme';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

type Props = { points: Point[]; height?: number };

/**
 * Percurso da corrida. Com token do Mapbox, usa a imagem estática no estilo escuro (como no feed);
 * sem token, desenha só a linha do percurso, para a prova funcionar antes da conta do Mapbox existir.
 */
export function RouteMap({ points, height = 200 }: Props) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={[styles.box, { height }]} onLayout={onLayout}>
      {width > 0 &&
        (MAPBOX_TOKEN ? (
          <Image
            source={{ uri: mapboxStaticUrl(points, MAPBOX_TOKEN, width, height) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel="Mapa do percurso"
          />
        ) : (
          <RouteLine points={points} width={width} height={height} />
        ))}
    </View>
  );
}

function RouteLine({ points, width, height }: { points: Point[]; width: number; height: number }) {
  const pts = downsample(points, 500);
  const lats = pts.map((p) => p.lat);
  const lngs = pts.map((p) => p.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  // Corrige a largura da longitude pela latitude, para o desenho não sair esticado.
  const lngScale = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const spanX = Math.max((maxLng - minLng) * lngScale, 1e-9);
  const spanY = Math.max(maxLat - minLat, 1e-9);
  const pad = 20;
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;
  const svgPoints = pts
    .map((p) => `${offsetX + (p.lng - minLng) * lngScale * scale},${offsetY + (maxLat - p.lat) * scale}`)
    .join(' ');

  return (
    <Svg width={width} height={height} accessibilityLabel="Desenho do percurso">
      <Polyline
        points={svgPoints}
        fill="none"
        stroke={MODALITIES.run.color}
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.background },
});
