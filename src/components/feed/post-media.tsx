import { useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import { RoutePhoto } from '@/components/map/route-photo';
import { feedPhotos, PHOTO_GAP, snugPhotos } from '@/feed/photo-size';
import { mix, useTheme } from '@/theme';
import type { Frame } from '@/components/hold/lift';
import { PhotoRow } from './photo-row';
import { Thumb, type Picture, type Tapped } from './thumb';

type Props = {
  /** O quadro na tela: ele pode ser mais estreito que o post. */
  box?: RefObject<ComponentRef<typeof View> | null>;
  route: string[];
  photos: Picture[];
  color: string;
  /** Largura já conhecida: a cópia levantada da lista nasce pronta. */
  width?: number;
  /** `width` é a do próprio quadro, e não a da coluna: segurar a foto levanta só ela. */
  snug?: boolean;
  tapped?: Tapped;
  /** Abre a foto tocada na tela inteira, saindo de onde ela está. */
  onPhoto?: (index: number, from: Frame) => void;
  /** A foto aberta sai do lugar: fica o espaço vazio até ela voltar. */
  away?: number | null;
  /** A foto aberta está agora em outro lugar da tela: a pessoa passou para outra. */
  onMoved?: (at: Frame) => void;
  /** Quanto a fileira passa da coluna para cada lado, até a borda do post. */
  bleed?: { left: number; right: number };
};

const MAP_RATIO = 1.8;
const NONE = { left: 0, right: 0 };
export const RADIUS = 15;

/** O quadro do post: a foto, a capa do vídeo ou o mapa do percurso. */
export function PostMedia({ box, route, photos, color, width: known = 0, snug = false, tapped, onPhoto, away = null, onMoved, bleed = NONE }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(known);
  if (photos.length === 0 && route.length === 0) return null;
  const sizes = width > 0 ? (snug ? snugPhotos : feedPhotos)(photos, width, PHOTO_GAP) : [];
  const height = sizes[0]?.height ?? Math.round(width / MAP_RATIO);
  if (photos.length > 2) {
    return (
      <View style={styles.room} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <PhotoRow {...{ photos, sizes, bleed, tapped, onPhoto, away, onMoved }} room={width} radius={RADIUS} still={known > 0} /> : <View style={styles.wait} />}
      </View>
    );
  }
  // Foto estreita, quadro estreito: segurar, apertar e os cantos redondos seguem a foto, e não a coluna.
  const wide = sizes.length > 0 ? sizes.reduce((all, s) => all + s.width, PHOTO_GAP * (sizes.length - 1)) : '100%';
  // Atrás de foto não vai cor: ela apareceria na beirada ao apertar, e piscaria na cópia que ainda não carregou.
  const ground = photos.length > 0 ? (known > 0 || photos.length > 1 ? 'transparent' : colors.card) : mix(color, colors.background, 0.86);
  return (
    <View style={styles.room} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View ref={box} style={[styles.frame, { backgroundColor: ground, width: wide, height: height || 180 }]} collapsable={false}>
        {photos.length > 0
          ? photos.map((p, i) => (
              <Thumb key={p.url} radius={photos.length > 1 ? RADIUS : 0} url={p.url} width={sizes[i]?.width} still={known > 0} away={away === i} tapped={tapped} seconds={p.video?.durationS} label={`${p.video ? 'Vídeo' : 'Foto'}${photos.length > 1 ? ` ${i + 1}` : ''} do post`} onOpen={(from) => onPhoto?.(i, from)} onMoved={onMoved} />
            ))
          : width > 0 && <RoutePhoto still={known > 0} route={route} color={color} width={width} height={height} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { width: '100%' },
  wait: { height: 300 },
  frame: { borderRadius: RADIUS, overflow: 'hidden', flexDirection: 'row', gap: PHOTO_GAP },
});
