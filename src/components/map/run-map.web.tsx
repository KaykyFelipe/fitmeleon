import { StyleSheet, View } from 'react-native';

import { RouteTail } from '@/components/workouts/run/route-tail';
import type { ExploreMapProps, LiveMapProps, RouteOverviewProps } from './run-map.types';

/** O mapa do Mapbox é nativo. No navegador, que serve só para desenvolver, o percurso aparece sem ruas. */
export const HAS_MAP = false;

export const LiveMap = ({ segments, color, top, bottom, label }: LiveMapProps) => (
  <View style={[StyleSheet.absoluteFill, { paddingTop: top, paddingBottom: bottom }]}>
    <RouteTail segments={segments} color={color} runner="moving" label={label} />
  </View>
);

export const RouteOverview = (props: RouteOverviewProps) => <RouteTail {...props} />;

export const ExploreMap = ({ segments, color, top, bottom, trimmed, label }: ExploreMapProps) => (
  <View style={[StyleSheet.absoluteFill, { paddingTop: top, paddingBottom: bottom }]}>
    <RouteTail segments={segments} color={color} marks={!trimmed} label={label} />
  </View>
);
