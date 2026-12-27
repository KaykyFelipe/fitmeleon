import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Mapbox, { Camera, CircleLayer, LineLayer, MapView, ShapeSource, SymbolLayer } from '@rnmapbox/maps';
import type { FeatureCollection, Position } from 'geojson';
import { memo, useEffect, useEffectEvent, useRef, useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { Tap } from '@/components/tap';
import { RouteTail } from '@/components/workouts/run/route-tail';
import { fitRoute, kmPoints, MAP_STYLE, ROUTE_LINE, SATELLITE_STYLE, splitRoute, type Point } from '@/lib/geo';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { MIN_TOUCH, themed, useTheme } from '@/theme';
import type { ExploreMapProps, LiveMapProps, RouteOverviewProps } from './run-map.types';

export const HAS_MAP = MAPBOX_TOKEN !== '';
if (HAS_MAP) {
  Mapbox.setAccessToken(MAPBOX_TOKEN);
  // Por padrão, o Mapbox recebe a localização de quem usa o mapa. O Fitmeleon não manda.
  Mapbox.setTelemetryEnabled(false);
}

/** Perto o bastante para ler o nome das ruas. */
const ZOOM = 16;
/** Sem internet, tenta de novo de tempos em tempos. As ruas já vistas ficam guardadas no aparelho. */
const RETRY_MS = 20_000;
const at = (p: Point): Position => [p.lng, p.lat];

const lines = (segments: Point[][]): FeatureCollection => ({
  type: 'FeatureCollection',
  features: segments.filter((s) => s.length > 1).map((s) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: s.map(at) } })),
});
const dots = (points: (Point & { km?: number })[]): FeatureCollection => ({
  type: 'FeatureCollection',
  features: points.map((p) => ({ type: 'Feature', properties: { km: String(p.km ?? '') }, geometry: { type: 'Point', coordinates: at(p) } })),
});

type MapEvents = Pick<ComponentProps<typeof MapView>, 'onMapLoadingError' | 'onDidFinishLoadingStyle'>;

/**
 * Sem o estilo, o Mapbox não desenha nada, nem a faixa. `drawn`: mostrar o desenho do percurso por cima, até as ruas
 * chegarem. `missing`: nem adianta ter mapa por baixo até a próxima tentativa.
 * O desenho fica sempre no mesmo lugar da árvore: remontado a cada tentativa, ele piscaria.
 */
function useStreets(): { missing: boolean; drawn: boolean; events: MapEvents } {
  const [missing, setMissing] = useState(!HAS_MAP);
  const [drawn, setDrawn] = useState(!HAS_MAP);
  useEffect(() => {
    if (!missing || !HAS_MAP) return;
    const timer = setTimeout(() => setMissing(false), RETRY_MS);
    return () => clearTimeout(timer);
  }, [missing]);
  return {
    missing,
    drawn,
    events: {
      onMapLoadingError: (e) => {
        if (e?.type !== 'style') return;
        setMissing(true);
        setDrawn(true);
      },
      onDidFinishLoadingStyle: () => setDrawn(false),
    },
  };
}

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
  const { colors } = useTheme();
    return (
      <ShapeSource id="km" shape={dots(points)}>
        <CircleLayer id="km-bola" style={{ circleRadius: 11, circleColor: colors.background, circleStrokeWidth: 2, circleStrokeColor: color }} />
        <SymbolLayer id="km-numero" style={{ textField: ['get', 'km'], textSize: 12, textColor: colors.text, textAllowOverlap: true, textIgnorePlacement: true }} />
      </ShapeSource>
    );
  },
  (a, b) => a.points.length === b.points.length && a.points.at(-1)?.km === b.points.at(-1)?.km && a.color === b.color,
);

/** Onde começou e onde terminou. */
function Ends({ from, to, color }: { from: Point; to: Point; color: string }) {
  const { colors } = useTheme();
  return (
    <>
      <ShapeSource id="largada" shape={dots([from])}>
        <CircleLayer id="largada-ponto" style={{ circleRadius: 5, circleColor: colors.background, circleStrokeWidth: 3, circleStrokeColor: colors.text }} />
      </ShapeSource>
      <ShapeSource id="chegada" shape={dots([to])}>
        <CircleLayer id="chegada-ponto" style={{ circleRadius: 6, circleColor: color, circleStrokeWidth: 3, circleStrokeColor: colors.text }} />
      </ShapeSource>
    </>
  );
}

/** Mapa de ruas da corrida, na tela inteira. A faixa cresce a cada passo. */
export function LiveMap({ segments, color, here, top, bottom, locked = false, label }: LiveMapProps) {
  const { dark, lift } = useTheme();
  const styles = useStyles();
  const camera = useRef<Camera>(null);
  const [follow, setFollow] = useState(true);
  /** Voltando para a pessoa, o zoom vai junto com o lugar até chegar: uma ordem nova para a câmera cancela a anterior. */
  const rezoom = useRef(false);
  const { missing, drawn, events } = useStreets();
  const { lat, lng } = here;
  const { settled, tip, count } = splitRoute(segments);
  const total = segments.reduce((n, s) => n + s.length, 0);

  useEffect(() => {
    if (!follow || missing) return;
    camera.current?.setCamera({
      centerCoordinate: [lng, lat],
      zoomLevel: rezoom.current ? ZOOM : undefined,
      padding: { paddingTop: top, paddingBottom: bottom, paddingLeft: 0, paddingRight: 0 },
      animationMode: 'easeTo',
      animationDuration: 600,
    });
  }, [bottom, follow, lat, lng, missing, top]);

  const recenter = () => {
    rezoom.current = true;
    setFollow(true);
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      {!missing && (
        <View style={StyleSheet.absoluteFill} accessible accessibilityRole="image" accessibilityLabel={label}>
          <MapView
            style={styles.fill}
            styleURL={`mapbox://styles/${MAP_STYLE[dark ? 'dark' : 'light']}`}
            {...events}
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
              if (Math.abs(state.properties.zoom - ZOOM) < 0.01) rezoom.current = false;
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
      )}
      {drawn && (
        <View style={[StyleSheet.absoluteFill, styles.cover, { paddingTop: top, paddingBottom: bottom }]}>
          <RouteTail segments={segments.length > 0 ? segments : [[here]]} color={color} runner="moving" label={label} />
        </View>
      )}
      {!follow && !locked && !drawn && (
        <Tap style={[styles.center, { bottom: bottom + 14 }]} onPress={recenter} accessibilityLabel="Voltar para onde estou">
          <MaterialCommunityIcons name="crosshairs-gps" size={25} color={lift(color, 0.42)} />
        </Tap>
      )}
    </View>
  );
}

/** O percurso inteiro sobre o mapa, parado: resumo e detalhe da atividade. Ocupa todo o espaço que recebe. */
export function RouteOverview({ segments, color, label }: RouteOverviewProps) {
  const { dark } = useTheme();
  const styles = useStyles();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { missing, drawn, events } = useStreets();
  const all = segments.flat();
  if (all.length === 0) return null;
  const view = box && fitRoute(all, { ...box, pad: 34 });
  return (
    <View
      style={[styles.fill, styles.card]}
      onLayout={({ nativeEvent: { layout } }) => setBox({ width: layout.width, height: layout.height })}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      {!missing && (
        <MapView
          style={styles.fill}
          styleURL={`mapbox://styles/${MAP_STYLE[dark ? 'dark' : 'light']}`}
          {...events}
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
          {view && <Camera centerCoordinate={at(view.center)} zoomLevel={view.zoom} animationMode="none" animationDuration={0} />}
          <Band id="percurso" segments={segments} color={color} version={all.length} />
          <KmMarks points={kmPoints(segments)} color={color} />
          <Ends from={all[0]} to={all[all.length - 1]} color={color} />
        </MapView>
      )}
      {drawn && (
        <View style={[StyleSheet.absoluteFill, !missing && styles.cover]}>
          <RouteTail segments={segments} color={color} label={label} />
        </View>
      )}
    </View>
  );
}

/** O percurso na tela inteira, para arrastar e aproximar. Abre enquadrado e volta ao lugar quando `fit` muda. */
export function ExploreMap({ segments, color, top, bottom, satellite, trimmed, fit, onMove, label }: ExploreMapProps) {
  const { dark } = useTheme();
  const styles = useStyles();
  const camera = useRef<Camera>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { missing, drawn, events } = useStreets();
  const all = segments.flat();
  const view = box && all.length > 0 ? fitRoute(all, { width: box.width, height: Math.max(1, box.height - top - bottom), pad: 38 }) : null;
  const place = view && {
    centerCoordinate: at(view.center),
    zoomLevel: view.zoom,
    padding: { paddingTop: top, paddingBottom: bottom, paddingLeft: 0, paddingRight: 0 },
  };
  const back = useEffectEvent(() => {
    if (place) camera.current?.setCamera({ ...place, animationMode: 'easeTo', animationDuration: 500 });
  });
  useEffect(() => {
    if (fit > 0) back();
  }, [fit]);
  return (
    <View style={StyleSheet.absoluteFill} onLayout={({ nativeEvent: { layout } }) => setBox({ width: layout.width, height: layout.height })}>
      {!missing && place && (
        <View style={StyleSheet.absoluteFill} accessible accessibilityRole="image" accessibilityLabel={label}>
          <MapView
            style={styles.fill}
            styleURL={`mapbox://styles/${satellite ? SATELLITE_STYLE : MAP_STYLE[dark ? 'dark' : 'light']}`}
            {...events}
            projection="mercator"
            // Dentro de uma janela do Android, a outra superfície aparece por baixo de tudo.
            surfaceView={false}
            scaleBarEnabled={false}
            compassEnabled={false}
            pitchEnabled={false}
            rotateEnabled={false}
            logoPosition={{ bottom: bottom + 10, left: 14 }}
            attributionPosition={{ bottom: bottom + 8, left: 104 }}
            onCameraChanged={(state) => state.gestures.isGestureActive && onMove()}>
            <Camera ref={camera} defaultSettings={place} maxZoomLevel={20} />
            <Band id="percurso" segments={segments} color={color} version={all.length} />
            {!trimmed && <KmMarks points={kmPoints(segments)} color={color} />}
            {!trimmed && <Ends from={all[0]} to={all[all.length - 1]} color={color} />}
          </MapView>
        </View>
      )}
      {drawn && (
        <View style={[StyleSheet.absoluteFill, styles.cover, { paddingTop: top, paddingBottom: bottom }]}>
          <RouteTail segments={segments} color={color} marks={!trimmed} label={label} />
        </View>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  fill: { flex: 1 },
  cover: { backgroundColor: colors.background },
  card: { borderRadius: 22, overflow: 'hidden' },
  center: {
    position: 'absolute', right: 14, width: MIN_TOUCH + 4, height: MIN_TOUCH + 4, borderRadius: MIN_TOUCH, backgroundColor: colors.smoke, borderWidth: 1, borderColor: colors.skyLine,
    alignItems: 'center', justifyContent: 'center',
  },
}));
