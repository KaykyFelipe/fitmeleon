import { useContext, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { PHOTO_GAP, rowStop } from '@/feed/photo-size';
import type { Frame } from '@/components/hold/lift';
import { PagesSwipe } from './swipe';
import { Thumb, type Picture, type Tapped } from './thumb';

/** Quantas fotos a fileira baixa antes de a pessoa mexer nela. */
const AWAKE = 3;

type Props = {
  photos: Picture[];
  sizes: { width: number; height: number }[];
  /** A largura da coluna do post. */
  room: number;
  radius: number;
  bleed: { left: number; right: number };
  still: boolean;
  tapped?: Tapped;
  onPhoto?: (index: number, from: Frame) => void;
  away: number | null;
  onMoved?: (at: Frame) => void;
};

/** Três fotos ou mais: uma fileira que corre para o lado, de uma borda à outra do post. */
export function PhotoRow({ photos, sizes, room, radius, bleed, still, tapped, onPhoto, away, onMoved }: Props) {
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const [touched, setTouched] = useState(false);
  const pages = useContext(PagesSwipe);
  const native = useMemo(() => {
    const scroll = Gesture.Native();
    return pages ? scroll.blocksExternalGesture(pages) : scroll;
  }, [pages]);

  // Quem passa as fotos na tela inteira encontra a fileira na foto em que parou.
  const last = useRef<number | null>(null);
  const stop = away === null ? 0 : rowStop(sizes, away, PHOTO_GAP, room);
  useEffect(() => {
    if (away !== null && last.current !== null && last.current !== away) row.current?.scrollTo({ x: stop, animated: false });
    last.current = away;
  }, [away, stop]);

  return (
    <GestureDetector gesture={native} touchAction="auto">
      <ScrollView
        ref={row}
        horizontal
        showsHorizontalScrollIndicator={false}
        overScrollMode="never"
        onScroll={touched ? undefined : () => setTouched(true)}
        scrollEventThrottle={100}
        style={{ height: sizes[0].height, marginLeft: -bleed.left, marginRight: -bleed.right }}
        contentContainerStyle={[styles.photos, { paddingLeft: bleed.left, paddingRight: bleed.right }]}>
        {photos.map((p, i) => (
          <Thumb
            key={p.url} url={p.url} width={sizes[i].width} radius={radius} still={still} away={away === i} asleep={!touched && i >= AWAKE && (away === null || Math.abs(away - i) > 1)}
            tapped={tapped} seconds={p.video?.durationS} label={`${p.video ? 'Vídeo' : 'Foto'} ${i + 1} do post`} onOpen={(from) => onPhoto?.(i, from)} onMoved={onMoved}
          />
        ))}
      </ScrollView>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ photos: { gap: PHOTO_GAP } });
