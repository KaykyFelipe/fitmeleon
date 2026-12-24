import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Grid, RouteNeon, ROUTE_RATIO } from '@/components/feed/route-neon';
import { drawing } from '@/feed/post';
import { mapboxStaticUrl } from '@/lib/geo';
import { MAPBOX_TOKEN } from '@/lib/mapbox';
import { fonts, mix, useTheme } from '@/theme';

type Props = {
  route: string[];
  color: string;
  width: number;
  height: number;
  /** Cópia de um mapa que já está na tela: aparece pronta, sem clarear. */
  still?: boolean;
};

/** Imagem do mapa com o percurso do post. Sem token ou sem internet, fica só o desenho em neon. */
export function RoutePhoto({ route, color, width, height, still = false }: Props) {
  const { colors, dark } = useTheme();
  const [failed, setFailed] = useState<string | null>(null);
  const url = MAPBOX_TOKEN ? mapboxStaticUrl(route, MAPBOX_TOKEN, { width, height, color, dark }) : null;
  const small = width < 160;
  const inside = Math.min(width, height * ROUTE_RATIO);
  return (
    <View
      style={[styles.box, { width, height, backgroundColor: mix(color, colors.background, 0.86) }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Mapa do percurso, sem o começo e o fim">
      {url && failed !== url ? (
        <>
          <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={still ? 0 : 250} cachePolicy="memory-disk" onError={() => setFailed(url)} />
          {/* A imagem vem com a marca do Mapbox, que os termos deles não deixam tirar. O crédito em texto também é obrigatório: aqui ele vai sem a tarja branca. */}
          <Text style={[styles.credit, { color: dark ? '#a9aeb5' : colors.textSecondary }]} maxFontSizeMultiplier={1}>
            © Mapbox © OpenStreetMap
          </Text>
        </>
      ) : (
        <>
          {!small && <Grid color={color} width={width} height={height} />}
          <RouteNeon shape={drawing(route)} color={color} width={inside} stroke={small ? 3 : 5} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  credit: { position: 'absolute', right: 8, bottom: 5, fontFamily: fonts.body, fontSize: 9, lineHeight: 12 },
});
