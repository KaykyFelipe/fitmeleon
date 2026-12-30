import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image as Drawing, useImage } from '@shopify/react-native-skia';
import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { makeCover, pickCover, type LocalVideo } from '@/feed/videos';
import { fit, type Size } from '@/media/crop';
import { cropOf, partOf, type VideoEdit } from '@/media/edit';
import { stillOf, type Still } from '@/media/frames';
import { mute, seekTo } from '@/media/player';
import { firstTrim, MAX_VIDEO_S, spanOf, type Strip } from '@/media/trim';
import { formatNumber } from '@/lib/format';
import { fonts } from '@/theme';
import { Chip, DARK, SaveButton, Tool, Tools, TopBar } from './bar';
import { CropTool } from './crop-tool';
import { useBack, useLeave } from './leave';
import { Timeline } from './timeline';

type Props = {
  video: LocalVideo;
  onDone: (video: LocalVideo, cover: Size & { uri: string }) => void;
  onClose: () => void;
};
const SIDE = 28;

/** Editar o vídeo do post: o trecho, a capa, o corte da imagem e o som. O arquivo original não muda até o post sair. */
export function VideoEditor({ video, onDone, onClose }: Props) {
  const { uri, duration, width, height } = video;
  const [edit, setEdit] = useState<VideoEdit>(video.edit);
  const [mode, setMode] = useState<'trim' | 'cover' | 'crop'>('trim');
  const [stage, setStage] = useState<Size | null>(null);
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState<Still | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const size = { width, height };

  const player = useVideoPlayer(uri, (p) => {
    p.muted = video.edit.muted;
    p.timeUpdateEventInterval = 0.05;
    p.currentTime = video.edit.start;
  });
  const strip = useSharedValue<Strip>({ start: edit.start, end: edit.end, from: Math.max(0, Math.min(duration - spanOf(duration), edit.start - 2)) });
  const head = useSharedValue(edit.start);

  useEventListener(player, 'playingChange', ({ isPlaying }) => setPlaying(isPlaying));
  // O trecho toca em círculo.
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!player.playing) return;
    const { start, end } = strip.get();
    if (currentTime >= end - 0.03 || currentTime < start - 0.3) {
      seekTo(player, start);
      head.set(start);
    } else head.set(currentTime);
  });
  useEventListener(player, 'playToEnd', () => {
    seekTo(player, strip.get().start);
    player.play();
  });

  // Procurar um quadro leva tempo: enquanto o dedo corre, só o último pedido importa.
  const wanted = useRef<{ time: number; timer: ReturnType<typeof setTimeout> | null }>({ time: 0, timer: null });
  useEffect(() => {
    const w = wanted.current;
    return () => {
      if (w.timer) clearTimeout(w.timer);
    };
  }, []);
  const seek = (time: number) => {
    wanted.current.time = time;
    if (mode === 'cover') setEdit((e) => ({ ...e, cover: { at: time } }));
    wanted.current.timer ??= setTimeout(() => {
      wanted.current.timer = null;
      seekTo(player, wanted.current.time);
    }, 70);
  };
  const toggle = () => {
    if (player.playing) return player.pause();
    const { start, end } = strip.get();
    if (player.currentTime >= end - 0.1 || player.currentTime < start) seekTo(player, start);
    player.play();
  };
  const openCrop = async () => {
    player.pause();
    setMessage(null);
    try {
      setStill(await stillOf(uri, head.get()));
      setMode('crop');
    } catch {
      setMessage('Não deu para abrir esse quadro. Tente de novo.');
    }
  };
  // A tela do vídeo é outra depois do corte: ela volta para o mesmo segundo.
  const endCrop = () => {
    setMode('trim');
    seekTo(player, head.get());
  };
  const fromGallery = async () => {
    player.pause();
    try {
      const picture = await pickCover();
      if (picture) setEdit((e) => ({ ...e, cover: { picture } }));
    } catch {
      setMessage('Não deu para abrir essa foto. Tente outra.');
    }
  };
  const save = async () => {
    setBusy(true);
    setMessage(null);
    player.pause();
    try {
      const next = { ...video, edit };
      onDone(next, await makeCover(next));
    } catch {
      setMessage('Não deu para guardar o vídeo. Tente de novo.');
      setBusy(false);
    }
  };

  const { leave, question } = useLeave(edit !== video.edit && !busy, onClose);
  useBack(leave);

  const crop = cropOf(edit.shape, size);
  const part = partOf(crop, size);
  const box = stage ? fit(crop.w / crop.h, stage) : null;
  const cover = edit.cover && 'picture' in edit.cover ? edit.cover.picture : null;
  const changed = JSON.stringify({ ...edit }) !== JSON.stringify({ ...firstTrim(duration), muted: false, shape: { turns: 0, angle: 0, ratio: 'free', base: null }, cover: null });

  if (mode === 'crop' && still) {
    return (
      <CropTool
        size={size} value={edit.shape} turnable={false} onCancel={endCrop}
        onDone={(shape) => {
          setEdit({ ...edit, shape });
          endCrop();
        }}>
        <Quadro uri={still.uri} size={size} />
      </CropTool>
    );
  }
  return (
    <View style={styles.screen}>
      <TopBar
        title={mode === 'cover' ? 'Capa' : `${formatNumber(edit.end - edit.start, 1, 1)} s`} onClose={leave} closeLabel="Fechar sem salvar"
        right={<SaveButton busy={busy} onPress={save} />}
      />
      <View style={styles.stage} onLayout={(e) => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        {box && (
          <View style={[styles.window, { width: box.width, height: box.height }]}>
            <VideoView
              player={player} nativeControls={false} contentFit="fill" surfaceType="textureView"
              style={{ position: 'absolute', width: box.width / part.width, height: box.height / part.height, left: (-part.x * box.width) / part.width, top: (-part.y * box.height) / part.height }}
            />
            {mode === 'cover' && cover && <Image source={cover.uri} style={StyleSheet.absoluteFill} contentFit="cover" />}
            <Pressable style={styles.tap} onPress={toggle} accessibilityRole="button" accessibilityLabel={playing ? 'Pausar' : 'Tocar'} disabled={mode === 'cover'}>
              {!playing && mode === 'trim' && (
                <View style={styles.play}>
                  <MaterialCommunityIcons name="play" size={34} color="#ffffff" />
                </View>
              )}
            </Pressable>
          </View>
        )}
      </View>
      <View style={styles.under}>
        {message ? (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        ) : mode === 'cover' ? (
          <Chip label="Da galeria" selected={cover !== null} onPress={fromGallery} />
        ) : (
          changed && (
            <Pressable
              hitSlop={8} accessibilityRole="button"
              onPress={() => {
                const trim = firstTrim(duration);
                strip.set({ ...trim, from: 0 });
                head.set(0);
                mute(player, false);
                seekTo(player, 0);
                setEdit({ ...trim, muted: false, shape: { turns: 0, angle: 0, ratio: 'free', base: null }, cover: null });
              }}>
              <Text style={styles.backText}>Voltar ao original</Text>
            </Pressable>
          )
        )}
      </View>
      <View style={styles.film}>
        {stage && (
          <Timeline
            player={player} duration={duration} size={size} width={stage.width - (SIDE - 12) * 2} strip={strip} head={head} mode={mode === 'cover' ? 'cover' : 'trim'} onSeek={seek} onHold={() => player.pause()}
            onTrim={(trim) => {
              if (trim.end - trim.start >= MAX_VIDEO_S - 0.01 && duration > MAX_VIDEO_S) haptic.select();
              // A capa que ficou fora do trecho volta a ser o primeiro quadro.
              setEdit((e) => ({ ...e, ...trim, cover: e.cover && 'at' in e.cover && (e.cover.at < trim.start || e.cover.at > trim.end) ? null : e.cover }));
            }}
          />
        )}
      </View>
      <Tools>
        <Tool icon="content-cut" label="Tempo" selected={mode === 'trim'} onPress={() => setMode('trim')} />
        <Tool
          icon="image-outline" label="Capa" selected={mode === 'cover'}
          onPress={() => {
            player.pause();
            const at = edit.cover && 'at' in edit.cover ? edit.cover.at : edit.start;
            head.set(at);
            seekTo(player, at);
            setMode('cover');
          }}
        />
        <Tool icon="crop" label="Cortar" onPress={openCrop} />
        <Tool
          icon={edit.muted ? 'volume-off' : 'volume-high'} label={edit.muted ? 'Sem som' : 'Com som'}
          onPress={() => {
            mute(player, !edit.muted);
            setEdit({ ...edit, muted: !edit.muted });
          }}
        />
      </Tools>
      {question}
    </View>
  );
}

/** O quadro parado do vídeo, para a ferramenta de cortar. */
function Quadro({ uri, size }: { uri: string; size: Size }) {
  const image = useImage(uri);
  return image && <Drawing image={image} x={0} y={0} width={size.width} height={size.height} fit="fill" />;
}

export const EditorLoading = () => (
  <View style={[styles.screen, styles.center]}>
    <ActivityIndicator color={DARK.action} />
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: DARK.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, marginHorizontal: 12, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  window: { overflow: 'hidden', borderRadius: 14, backgroundColor: '#000000' },
  tap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  play: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.6)' },
  under: { height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, color: DARK.action },
  message: { fontFamily: fonts.body, fontSize: 13.5, color: DARK.danger },
  film: { height: 66, alignItems: 'center' },
});
