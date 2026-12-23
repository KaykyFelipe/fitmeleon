import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { RoutePhoto } from '@/components/map/route-photo';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { contentsOf, numbersOf, type Attachment } from '@/feed/post';
import { colors, fonts, mix } from '@/theme';
import { ROUTE_RATIO } from './route-neon';

type Picture = { url: string; width: number; height: number };
type Props = { attachment: Attachment | null; photos: Picture[]; color: string };

const STRIP = 62;
/** Mapa pequeno, no canto da foto. */
const CORNER = 124;

/** Os números do treino, por cima da foto ou do percurso. */
export function Numbers({ attachment, low = false }: { attachment: Attachment; low?: boolean }) {
  const list = numbersOf(attachment);
  if (list.length === 0) return null;
  return (
    <View style={[styles.numbers, low && styles.low]}>
      {list.map((n) => (
        <View key={n.label} style={styles.number} accessible accessibilityLabel={`${n.label}: ${n.value}`}>
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
            {n.value}
          </Text>
          <Text style={styles.label} maxFontSizeMultiplier={1.2}>
            {n.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Escurece o pé da foto: os números precisam ser lidos em cima de qualquer uma. */
function Shade() {
  const id = useSvgId('sombra');
  return (
    <View style={StyleSheet.absoluteFill} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="0.5" stopColor={colors.background} stopOpacity={0.78} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={0.94} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Quadro do post: foto, mapa do percurso ou o treino em texto, sempre com os números embaixo. */
export function PostMedia({ attachment, photos, color }: Props) {
  const [width, setWidth] = useState(0);
  const route = attachment?.route ?? [];
  if (photos.length === 0 && !attachment) return null;

  const strip = attachment && numbersOf(attachment).length > 0;
  const ground = { backgroundColor: mix(color, colors.background, 0.86) };
  // De retrato 4:5 a paisagem 16:10: foto muito comprida não toma a tela inteira.
  const ratio = photos.length > 1 ? 1.25 : photos[0] ? Math.min(1.6, Math.max(0.8, photos[0].width / photos[0].height)) : ROUTE_RATIO;

  if (photos.length > 0 || route.length > 0) {
    const height = photos.length > 0 ? width / ratio : width / ratio + (strip ? STRIP : 0);
    return (
      <View style={[styles.frame, ground, { height: height || 200 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {photos.length > 0 ? (
          <View style={styles.photos}>
            {photos.map((p, i) => (
              <Image key={p.url} source={p.url} style={styles.photo} contentFit="cover" transition={200} accessibilityLabel={photos.length > 1 ? `Foto ${i + 1} do post` : 'Foto do post'} />
            ))}
          </View>
        ) : (
          width > 0 && <RoutePhoto route={route} color={color} width={width} height={Math.round(width / ratio)} />
        )}
        {photos.length > 0 && route.length > 0 && (
          <View style={styles.corner}>
            <RoutePhoto route={route} color={color} width={CORNER} height={CORNER} />
          </View>
        )}
        {strip && (
          <View style={[styles.strip, photos.length > 0 && styles.shade]}>
            {photos.length > 0 && <Shade />}
            <Numbers attachment={attachment} low={photos.length > 0} />
          </View>
        )}
      </View>
    );
  }

  const contents = attachment ? contentsOf(attachment) : '';
  return attachment ? (
    <View style={[styles.frame, styles.plain, ground, { borderColor: mix(color, colors.background, 0.62) }]}>
      <View style={styles.mark}>
        <MaterialCommunityIcons name={MODALITY_ICON[attachment.modality]} size={104} color={color} />
      </View>
      {contents !== '' && <Text style={styles.contents}>{contents}</Text>}
      <Numbers attachment={attachment} />
    </View>
  ) : null;
}

const styles = StyleSheet.create({
  frame: { width: '100%', borderRadius: 22, overflow: 'hidden' },
  photos: { ...StyleSheet.absoluteFill, flexDirection: 'row', gap: 3 },
  photo: { flex: 1 },
  corner: { position: 'absolute', top: 8, right: 8, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.55)' },
  strip: { position: 'absolute', left: 0, right: 0, bottom: 0, height: STRIP, justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.45)' },
  /** Sem margem aqui: no iPhone, ela encolheria o desenho da sombra. */
  shade: { height: STRIP + 34, justifyContent: 'flex-end', backgroundColor: 'transparent' },
  plain: { borderWidth: 1, paddingVertical: 16, paddingHorizontal: 4, gap: 14 },
  mark: { position: 'absolute', right: -14, top: -16, opacity: 0.13, transform: [{ rotate: '-12deg' }] },
  contents: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: '#d5d8dc', paddingHorizontal: 14 },
  numbers: { flexDirection: 'row', paddingHorizontal: 8 },
  low: { paddingBottom: 11 },
  number: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  value: { fontFamily: fonts.title, fontSize: 20, lineHeight: 25, letterSpacing: -0.3, color: colors.text, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11.5, lineHeight: 15, color: '#c9ccd1' },
});
