import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Mapbox, { Camera, CircleLayer, LineLayer, MapView, ShapeSource, SymbolLayer } from '@rnmapbox/maps';
import type { FeatureCollection, Position } from 'geojson';
import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Tap } from '@/components/tap';
import { RouteTail } from '@/components/workouts/run/route-tail';
import { kmPoints, MAP_STYLE, ROUTE_LINE, splitRoute, type Point } from '@/lib/geo';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { colors, MIN_TOUCH, mix } from '@/theme';
import type { LiveMapProps, RouteOverviewProps } from './run-map.types';

export const HAS_MAP = MAPBOX_TOKEN !== '';
if (HAS_MAP) {
  Mapbox.setAccessToken(MAPBOX_TOKEN);
  // Por padrão, o Mapbox recebe a localização de quem usa o mapa. O Fitmeleon não manda.
  Mapbox.setTelemetryEnabled(false);
}

const STYLE = `mapbox://styles/${MAP_STYLE}`;
/** Perto o bastante para ler o nome das ruas. */
const ZOOM = 16;
const at = (p: Point): Position => [p.lng, p.lat];

const lines = (segments: Point[][]): FeatureCollection => ({
  type: 'FeatureCollection',
  features: segments.filter((s) => s.length > 1).map((s) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: s.map(at) } })),
});
const dots = (points: (Point & { km?: number })[]): FeatureCollection => ({
  type: 'FeatureCollection',
  features: points.map((p) => ({ type: 'Feature', properties: { km: String(p.km ?? '') }, geometry: { type: 'Point', coordinates: at(p) } })),
});

/** A faixa do percurso, com brilho de neon. `version` diz quando ela mudou: sem isso, cada passo mandaria a corrida inteira para o mapa. */
const Band = memo(
  function Band({ id, segments, color }: { id: string; segments: Point[][]; color: string; version: number }) {
    const shared = { lineColor: color, lineCap: 'round', lineJoin: 'round' } as const;
    return (
      <ShapeSource id={id} shape={lines(segments)}>
        <LineLayer id={`${id}-brilho`} style={{ ...shared, lineWidth: ROUTE_LINE.glow + 4, lineOpacity: ROUTE_LINE.glowOpacity, lineBlur: 6 }} />
        <LineLayer id={`${id}-faixa`} style={{ ...shared, lineWidth: ROUTE_LINE.line + 2 }} />
      </ShapeSource>
    );
  },
  (a, b) => a.version === b.version && a.color === b.color,
);

const KmMarks = memo(
  function KmMarks({ points, color }: { points: ReturnType<typeof kmPoints>; color: string }) {
    return (
      <ShapeSource id="km" shape={dots(points)}>
        <CircleLayer id="km-bola" style={{ circleRadius: 11, circleColor: colors.background, circleStrokeWidth: 2, circleStrokeColor: color }} />
        <SymbolLayer id="km-numero" style={{ textField: ['get', 'km'], textSize: 12, textColor: colors.text, textAllowOverlap: true, textIgnorePlacement: true }} />
      </ShapeSource>
    );
  },
  (a, b) => a.points.length === b.points.length && a.points.at(-1)?.km === b.points.at(-1)?.km && a.color === b.color,
);

/** Mapa de ruas da corrida, na tela inteira. A faixa cresce a cada passo. */
export function LiveMap({ segments, color, here, top, bottom, locked = false, label }: LiveMapProps) {
  const camera = useRef<Camera>(null);
  const [follow, setFollow] = useState(true);
  const { lat, lng } = here;
  const { settled, tip, count } = splitRoute(segments);
  const total = segments.reduce((n, s) => n + s.length, 0);

  useEffect(() => {
    if (!follow || !HAS_MAP) return;
    camera.current?.setCamera({
      centerCoordinate: [lng, lat],
      padding: { paddingTop: top, paddingBottom: bottom, paddingLeft: 0, paddingRight: 0 },
      animationMode: 'easeTo',
      animationDuration: 600,
    });
  }, [bottom, follow, lat, lng, top]);

  if (!HAS_MAP) {
    return (
      <View style={[StyleSheet.absoluteFill, { paddingTop: top, paddingBottom: bottom }]}>
        <RouteTail segments={segments.length > 0 ? segments : [[here]]} color={color} runner="moving" label={label} />
      </View>
    );
  }
  const recenter = () => {
    camera.current?.setCamera({ zoomLevel: ZOOM, animationMode: 'easeTo', animationDuration: 300 });
    setFollow(true);
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={StyleSheet.absoluteFill} accessible accessibilityRole="image" accessibilityLabel={label}>
        <MapView
          style={styles.fill}
          styleURL={STYLE}
          projection="mercator"
          preferredFramesPerSecond={30}
          scaleBarEnabled={false}
          compassEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
          scrollEnabled={!locked}
          zoomEnabled={!locked}
          logoPosition={{ bottom: bottom + 10, left: 14 }}
          attributionPosition={{ bottom: bottom + 8, left: 104 }}
          onCameraChanged={(state) => {
            if (follow && state.gestures.isGestureActive) setFollow(false);
          }}>
          <Camera
            ref={camera}
            defaultSettings={{ centerCoordinate: [lng, lat], zoomLevel: ZOOM, padding: { paddingTop: top, paddingBottom: bottom, paddingLeft: 0, paddingRight: 0 } }}
          />
          <Band id="feito" segments={settled} color={color} version={count} />
          <Band id="ponta" segments={tip} color={color} version={total} />
          <KmMarks points={kmPoints(segments)} color={color} />
          <ShapeSource id="aqui" shape={dots([here])}>
            <CircleLayer id="aqui-luz" style={{ circleRadius: 24, circleColor: color, circleOpacity: 0.28 }} />
            <CircleLayer id="aqui-ponto" style={{ circleRadius: 8, circleColor: color, circleStrokeWidth: 4, circleStrokeColor: '#ffffff' }} />
          </ShapeSource>
        </MapView>
      </View>
      {!follow && !locked && (
        <Tap style={[styles.center, { bottom: bottom + 14 }]} onPress={recenter} accessibilityLabel="Voltar para onde estou">
          <MaterialCommunityIcons name="crosshairs-gps" size={25} color={mix(color, '#ffffff', 0.42)} />
        </Tap>
      )}
    </View>
  );
}

/** O percurso inteiro sobre o mapa, parado: resumo e detalhe da atividade. Ocupa todo o espaço que recebe. */
export function RouteOverview({ segments, color, label }: RouteOverviewProps) {
  const [size, setSize] = useState('');
  const all = segments.flat();
  if (!HAS_MAP || all.length === 0) return <RouteTail segments={segments} color={color} label={label} />;
  const edge = (pick: (p: Point) => number, best: (a: number, b: number) => number) => all.map(pick).reduce((a, b) => best(a, b));
  const lat = (p: Point) => p.lat;
  const lng = (p: Point) => p.lng;
  const bounds = { ne: [edge(lng, Math.max), edge(lat, Math.max)], sw: [edge(lng, Math.min), edge(lat, Math.min)] };
  const around = { paddingTop: 34, paddingBottom: 38, paddingLeft: 30, paddingRight: 30 };
  return (
    <View
      style={[styles.fill, styles.card]}
      onLayout={({ nativeEvent: { layout } }) => setSize(`${Math.round(layout.width)}x${Math.round(layout.height)}`)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      <MapView
        style={styles.fill}
        styleURL={STYLE}
        projection="mercator"
        // No Android, a outra superfície não respeita os cantos redondos.
        surfaceView={false}
        scaleBarEnabled={false}
        compassEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
        scrollEnabled={false}
        zoomEnabled={false}
        logoPosition={{ bottom: 8, left: 10 }}
        attributionPosition={{ bottom: 6, left: 100 }}>
        {/* O enquadramento depende do tamanho: quando a tela assenta, ele é refeito. */}
        {size !== '' && <Camera key={size} bounds={{ ...bounds, ...around }} maxZoomLevel={17} animationMode="none" animationDuration={0} />}
        <Band id="percurso" segments={segments} color={color} version={all.length} />
        <KmMarks points={kmPoints(segments)} color={color} />
        <ShapeSource id="largada" shape={dots([all[0]])}>
          <CircleLayer id="largada-ponto" style={{ circleRadius: 5, circleColor: colors.background, circleStrokeWidth: 3, circleStrokeColor: '#ffffff' }} />
        </ShapeSource>
        <ShapeSource id="chegada" shape={dots([all[all.length - 1]])}>
          <CircleLayer id="chegada-ponto" style={{ circleRadius: 6, circleColor: color, circleStrokeWidth: 3, circleStrokeColor: '#ffffff' }} />
        </ShapeSource>
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 22, overflow: 'hidden' },
  center: {
    position: 'absolute', right: 14, width: MIN_TOUCH + 4, height: MIN_TOUCH + 4, borderRadius: MIN_TOUCH, backgroundColor: 'rgba(11, 12, 13, 0.86)', borderWidth: 1, borderColor: '#26344a',
    alignItems: 'center', justifyContent: 'center',
  },
});
