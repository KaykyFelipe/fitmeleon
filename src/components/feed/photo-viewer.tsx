import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Face } from '@/components/face';
import { ClosedGlass } from '@/components/glass';
import { HiddenLogo } from '@/components/hidden-logo';
import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { useLike } from '@/feed/likes';
import { besides, PHOTO_GAP, positionOf } from '@/feed/photo-size';
import { labelOf, postTone, timeAgo, type Post } from '@/feed/post';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useFace } from '@/profile/faces';
import { fonts, GLIDE, MIN_TOUCH, MODALITIES, SNAP, THEMES, TIME } from '@/theme';
import { count } from '@/workouts/describe';
import type { Spot } from '@/components/hold/drop';
import { Bubble, ShareUp } from './icons';
import type { Frame } from '@/components/hold/lift';
import { ClipBar } from './clip-bar';
import { LikeChameleon } from './like-chameleon';
import { POST_ICON } from './post-head';
import { workoutIcon } from './workout-chip';

/** Quanto puxar a foto para ela voltar ao post, e quanto empurrar para o lado para trocar de foto. */
const LET_GO = 90;
const TURN = 60;
/** Espaço entre uma foto e outra. */
const GAP = 16;
const ZOOM = 2.5;
const MAX_ZOOM = 4;
/** O fundo é preto nos dois modos, então as cores são sempre as do escuro. */
const INK = '#ffffff';
const SOFT = '#a4a9ae';
const BUTTON = '#1b1c1f';

/** As duas ficam fora das animações: escritas dentro delas, o otimizador do React as tira de lá e o app fecha no celular. */
function between(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}
function limit(value: number, most: number) {
  'worklet';
  return Math.max(-most, Math.min(most, value));
}

type Props = {
  post: Post;
  uid: string | undefined;
  now: Date;
  /** A foto tocada, onde ela estava na tela e o canto dela. */
  index: number;
  from: Frame;
  radius: number;
  /** A foto já está desenhada por cima: a do post pode sumir. */
  onReady: () => void;
  /** A pessoa passou para a outra foto: é ela que fecha de volta no post. */
  onTurn: (index: number) => void;
  onClosed: () => void;
  onReply: () => void;
  /** Sem ele, o post não sai do app: é só para seguidores. */
  onShare?: () => void;
  /** As opções do post, abertas no ponto tocado. `leave` fecha a foto e só então faz o resto. */
  menu?: (spot: Spot, close: () => void, leave: (then: () => void) => void) => ReactNode;
};

/** A foto na tela inteira. Voltar e opções em cima; quem postou, comentar e curtir embaixo. Um toque esconde tudo, puxar devolve ao post. */
export function PhotoViewer({ post, uid, now, index, from, radius, onReady, onTurn, onClosed, onReply, onShare, menu }: Props) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [first] = useState(index);
  const [foot, setFoot] = useState<number | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [shown, setShown] = useState(true);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [taps, setTaps] = useState(0);
  const face = useFace(post.authorId);
  const { on, toggle } = useLike({ postId: post.id, likes: post.likes }, uid);

  /** O vídeo da foto que está na tela. Ele toca enquanto ela está aberta. */
  const clip = post.photos[index].video;
  const player = useVideoPlayer(clip?.url ?? null, (p) => {
    p.loop = true;
    p.timeUpdateEventInterval = 0.2;
  });

  const open = useSharedValue(0);
  const leaving = useSharedValue(false);
  const bars = useSharedValue(1);
  const page = useSharedValue(index);
  const drag = useSharedValue<Spot>({ x: 0, y: 0 });
  const zoom = useSharedValue(1);
  const shift = useSharedValue<Spot>({ x: 0, y: 0 });
  const start = useSharedValue({ zoom: 1, x: 0, y: 0 });
  const axis = useSharedValue<'' | 'x' | 'y'>('');

  // A foto fica no espaço livre acima dos botões. A comprida demais usa a tela toda, e eles passam por cima dela.
  const thumbs = besides(from, post.photos.length, first, PHOTO_GAP);
  const places = post.photos.map((p, i) => {
    const ratio = p.width > 0 && p.height > 0 ? p.width / p.height : from.width / from.height;
    const width = Math.min(window.width, window.height * ratio);
    const height = width / ratio;
    const free = window.height - insets.top - (foot ?? 0);
    return {
      from: thumbs[i],
      to: { x: (window.width - width) / 2, y: height <= free ? insets.top + (free - height) / 2 : (window.height - height) / 2, width, height },
      covered: height > free,
    };
  });
  const many = places.length > 1;
  const current = places[index];

  // Se a foto demorar, ela abre assim mesmo e chega no caminho.
  useEffect(() => {
    const timer = setTimeout(() => setDrawn(true), 120);
    return () => clearTimeout(timer);
  }, []);
  const ready = drawn && foot !== null;
  useEffect(() => {
    if (!ready) return;
    onReady();
    open.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SNAP));
    // Só uma vez: um texto que cresce não abre a foto de novo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /** O iPhone não troca de tela nem abre o teclado com uma janela ainda saindo: o que vem depois espera por ela. */
  const leave = (then?: () => void) => {
    if (leaving.get()) return;
    leaving.set(true);
    if (clip) player.pause();
    const finish = () => {
      onClosed();
      if (then) setTimeout(then, 60);
    };
    drag.set(withTiming({ x: 0, y: 0 }, { duration: TIME.fade }));
    zoom.set(withTiming(1, { duration: TIME.fade }));
    shift.set(withTiming({ x: 0, y: 0 }, { duration: TIME.fade }));
    open.set(withTiming(0, { duration: TIME.fade }, () => scheduleOnRN(finish)));
  };
  const show = (next: boolean) => {
    bars.set(withTiming(next ? 1 : 0, { duration: TIME.fade }));
    setShown(next);
  };
  const flip = () => show(!shown);

  const hold = () => {
    'worklet';
    start.set({ zoom: zoom.get(), ...shift.get() });
  };
  /** Solta a foto ampliada sem deixar a borda dela entrar na tela. */
  const rest = () => {
    'worklet';
    const z = Math.max(1, zoom.get());
    zoom.set(withSpring(z, GLIDE));
    shift.set(
      withSpring(
        {
          x: limit(shift.get().x, Math.max(0, (current.to.width * z - window.width) / 2)),
          y: limit(shift.get().y, Math.max(0, (current.to.height * z - window.height) / 2)),
        },
        GLIDE,
      ),
    );
  };
  const pull = Gesture.Pan()
    .maxPointers(1)
    .onStart(() => {
      axis.set('');
      hold();
    })
    .onUpdate((e) => {
      if (zoom.get() > 1) {
        shift.set({ x: start.get().x + e.translationX, y: start.get().y + e.translationY });
        return;
      }
      // O primeiro aviso chega sem movimento: ainda não dá para saber o lado.
      if (axis.get() === '' && Math.hypot(e.translationX, e.translationY) < 3) return;
      if (axis.get() === '') axis.set(many && Math.abs(e.translationX) > Math.abs(e.translationY) ? 'x' : 'y');
      if (axis.get() === 'y') drag.set({ x: e.translationX, y: e.translationY });
      else {
        const to = index - e.translationX / (window.width + GAP);
        // Na primeira e na última, a foto resiste.
        const inside = Math.max(0, Math.min(places.length - 1, to));
        page.set(inside + (to - inside) * 0.3);
      }
    })
    .onEnd((e) => {
      if (zoom.get() > 1) rest();
      else if (axis.get() === 'x') {
        const step = e.translationX < -TURN || e.velocityX < -600 ? 1 : e.translationX > TURN || e.velocityX > 600 ? -1 : 0;
        const next = Math.max(0, Math.min(places.length - 1, index + step));
        page.set(withSpring(next, SNAP));
        if (next !== index) scheduleOnRN(onTurn, next);
      } else if (Math.hypot(e.translationX, e.translationY) > LET_GO || Math.hypot(e.velocityX, e.velocityY) > 900) scheduleOnRN(leave);
      else drag.set(withSpring({ x: 0, y: 0 }, GLIDE));
    });
  const pinch = Gesture.Pinch()
    .onStart(hold)
    .onUpdate((e) => zoom.set(Math.max(0.8, Math.min(MAX_ZOOM, start.get().zoom * e.scale))))
    .onEnd(() => {
      rest();
      // Ampliada, a foto passaria por trás dos botões.
      scheduleOnRN(show, zoom.get() <= 1);
    });
  const twice = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(220)
    .onEnd(() => {
      const near = zoom.get() > 1;
      zoom.set(withSpring(near ? 1 : ZOOM, GLIDE));
      shift.set(withSpring({ x: 0, y: 0 }, GLIDE));
      scheduleOnRN(show, near);
    });
  const once = Gesture.Tap().onEnd(() => scheduleOnRN(flip));
  const touch = Gesture.Race(Gesture.Simultaneous(pinch, pull), Gesture.Exclusive(twice, once));

  const back = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * (1 - Math.min(0.6, Math.hypot(drag.get().x, drag.get().y) / 400)) }));
  const controls = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * bars.get() * (1 - Math.min(1, Math.hypot(drag.get().x, drag.get().y) / 90)) }));

  const color = postTone(post.type, post.attachment, THEMES.dark);
  const touchable = { pointerEvents: shown ? 'auto' : 'none' } as const;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => (spot ? setSpot(null) : leave())}>
      <StatusBar style="light" />
      <ClosedGlass>
        <GestureHandlerRootView style={styles.fill} accessibilityViewIsModal>
          <Animated.View style={[StyleSheet.absoluteFill, styles.back, back]} />
          <GestureDetector gesture={touch}>
            <View style={StyleSheet.absoluteFill} collapsable={false}>
              {post.photos.map((p, i) => (
                <Picture key={p.url} url={p.url} position={positionOf(p)} player={i === index && p.video ? player : null} label={many ? `${p.video ? 'Vídeo' : 'Foto'} ${i + 1} de ${places.length}` : p.video ? 'Vídeo do post' : 'Foto do post'} i={i} active={i === index} place={places[i]} radius={many ? 0 : radius} onDrawn={() => i === first && setDrawn(true)} {...{ open, page, drag, zoom, shift }} />
              ))}
            </View>
          </GestureDetector>

          <View style={[styles.head, { top: insets.top + 4 }, touchable]} aria-hidden={!shown}>
            <Animated.View style={[styles.row, controls]}>
              <Tap style={styles.round} onPress={() => leave()} accessibilityLabel="Voltar">
                <MaterialCommunityIcons name="chevron-left" size={28} color={INK} />
              </Tap>
              {many && (
                <View style={styles.page}>
                  <Text style={styles.pageText} maxFontSizeMultiplier={1.2}>
                    {index + 1} de {places.length}
                  </Text>
                </View>
              )}
              {menu ? (
                <Tap style={styles.round} onPress={(e: GestureResponderEvent) => setSpot({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} accessibilityLabel={`Opções do post de ${post.name}`}>
                  <MaterialCommunityIcons name="dots-horizontal" size={23} color={INK} />
                </Tap>
              ) : (
                <View style={styles.round} />
              )}
            </Animated.View>
          </View>

          <View style={[styles.foot, touchable]} onLayout={(e) => setFoot(e.nativeEvent.layout.height)} aria-hidden={!shown}>
            <Animated.View style={[styles.stack, { paddingBottom: Math.max(insets.bottom, 14) }, current.covered && styles.over, controls]}>
              {clip && <ClipBar key={clip.url} player={player} seconds={clip.durationS} />}
              <View style={styles.who}>
                <View style={[styles.face, { borderColor: color }]} aria-hidden>
                  <Face name={post.name} url={face} size={37} ground={BUTTON} ink={INK} />
                </View>
                <View style={styles.names}>
                  <View style={styles.kind}>
                    <Text style={styles.name} numberOfLines={1}>
                      {post.name}
                    </Text>
                    <VipSeal id={post.authorId} />
                  </View>
                  <View style={styles.kind}>
                    {post.type !== 'free' && <MaterialCommunityIcons name={post.attachment ? workoutIcon(post.attachment) : POST_ICON[post.type]} size={14} color={color} />}
                    <Text style={styles.small} numberOfLines={1}>
                      {post.type !== 'free' && `${labelOf(post.type, MODALITIES, post.attachment)} · `}
                      {timeAgo(post.at, now)}
                    </Text>
                  </View>
                </View>
              </View>
              {post.text !== '' && (
                <Text style={styles.text} numberOfLines={3}>
                  {post.text}
                </Text>
              )}
              <View style={styles.actions}>
                <View style={styles.wide}>
                  <Tap style={styles.pill} onPress={() => leave(onReply)} accessibilityLabel={`Comentar. ${count(post.comments, 'comentário', 'comentários')}`}>
                    <Bubble size={20} color={INK} />
                    {post.comments > 0 && <Text style={styles.number}>{formatNumber(post.comments)}</Text>}
                  </Tap>
                </View>
                <View style={styles.wide}>
                  <Tap
                    style={styles.pill}
                    onPress={() => {
                      if (!on) haptic.success();
                      setTaps(taps + 1);
                      toggle();
                    }}
                    accessibilityLabel={`${on ? 'Descurtir' : 'Curtir'}. ${count(post.likes, 'curtida', 'curtidas')}`}
                    accessibilityState={{ selected: on }}>
                    <LikeChameleon on={on} taps={taps} size={25} ink={INK} paper={BUTTON} />
                    {post.likes > 0 && <Text style={styles.number}>{formatNumber(post.likes)}</Text>}
                  </Tap>
                </View>
                {onShare && (
                  <Tap style={[styles.pill, styles.square]} onPress={onShare} accessibilityLabel="Compartilhar">
                    <ShareUp size={20} color={INK} />
                  </Tap>
                )}
              </View>
              <Tap style={styles.write} onPress={() => leave(onReply)} accessibilityLabel="Escrever um comentário">
                <Text style={styles.hint} maxFontSizeMultiplier={1.3}>
                  Escreva um comentário
                </Text>
              </Tap>
            </Animated.View>
          </View>
          {spot && menu?.(spot, () => setSpot(null), leave)}
          <HiddenLogo over />
        </GestureHandlerRootView>
      </ClosedGlass>
    </Modal>
  );
}

type PictureProps = {
  url: string;
  /** O pedaço que aparece no post: a foto cresce a partir dele. */
  position: ReturnType<typeof positionOf>;
  label: string;
  /** Só no vídeo que está na tela. */
  player: VideoPlayer | null;
  i: number;
  /** É a que está na tela. */
  active: boolean;
  place: { from: Frame; to: Frame };
  radius: number;
  onDrawn: () => void;
  open: SharedValue<number>;
  page: SharedValue<number>;
  drag: SharedValue<Spot>;
  zoom: SharedValue<number>;
  shift: SharedValue<Spot>;
};

function Picture({ url, position, label, player, i, active, place, radius, onDrawn, open, page, drag, zoom, shift }: PictureProps) {
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const { from, to } = place;
  // O lugar vai à parte e só muda ao abrir e fechar: junto do resto, arrastar e ampliar fariam o Android calcular a tela de novo a cada quadro.
  const spot = useAnimatedStyle(() => {
    // Sem movimento, a foto já aparece no lugar final e só clareia.
    const k = reduce ? 1 : open.get();
    return {
      left: between(from.x, to.x, k),
      top: between(from.y, to.y, k),
      width: between(from.width, to.width, k),
      height: between(from.height, to.height, k),
    };
  });
  const style = useAnimatedStyle(() => {
    const t = open.get();
    const { x, y } = active ? drag.get() : { x: 0, y: 0 };
    const z = active ? zoom.get() : 1;
    return {
      // A vizinha espera fora da tela, e só existe com a foto já aberta.
      opacity: active ? (reduce ? t : 1) : t > 0.95 ? 1 : 0,
      borderRadius: Math.max(0, between(radius, 0, reduce ? 1 : t)),
      transform: [
        { translateX: (i - page.get()) * (window.width + GAP) + x + (active ? shift.get().x : 0) },
        { translateY: y + (active ? shift.get().y : 0) },
        { scale: z * (1 - Math.min(0.25, Math.hypot(x, y) / 1200)) },
      ],
    };
  });
  // O vídeo só sabe mostrar o meio. No caminho até o post, quem aparece é a capa, no pedaço escolhido.
  const clip = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, open.get() * 4 - 3)) }));
  return (
    <Animated.View style={[styles.picture, spot, style]} accessible accessibilityRole="image" accessibilityLabel={label} aria-hidden={!active}>
      {/* O toque fica com a tela: no navegador, a imagem se deixaria arrastar como arquivo. */}
      <Image source={url} style={styles.still} contentFit="cover" contentPosition={position} cachePolicy="memory-disk" onDisplay={onDrawn} />
      {player && (
        <Animated.View style={[StyleSheet.absoluteFill, clip]}>
          <VideoView player={player} style={styles.clip} contentFit="cover" nativeControls={false} surfaceType="textureView" />
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  back: { backgroundColor: '#000000' },
  picture: { position: 'absolute', overflow: 'hidden' },
  still: { flex: 1, pointerEvents: 'none' },
  clip: { width: '100%', height: '100%', pointerEvents: 'none' },
  head: { position: 'absolute', left: 12, right: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(27, 28, 31, 0.78)' },
  page: { height: 30, borderRadius: 15, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: 'rgba(27, 28, 31, 0.78)' },
  pageText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: INK, fontVariant: ['tabular-nums'] },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  stack: { paddingTop: 14, paddingHorizontal: 16, gap: 14 },
  over: { backgroundColor: 'rgba(0, 0, 0, 0.6)', boxShadow: '0 -14px 30px 14px rgba(0, 0, 0, 0.6)' },
  who: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  face: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: BUTTON },
  names: { flex: 1, minWidth: 0 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: INK },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  small: { flexShrink: 1, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: SOFT },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: INK },
  actions: { flexDirection: 'row', gap: 8 },
  wide: { flex: 1 },
  pill: { height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: BUTTON },
  square: { width: MIN_TOUCH },
  number: { fontFamily: fonts.bodyMedium, fontSize: 15, color: INK, fontVariant: ['tabular-nums'] },
  write: { minHeight: 50, borderRadius: 25, justifyContent: 'center', paddingHorizontal: 22, backgroundColor: '#242629' },
  hint: { fontFamily: fonts.body, fontSize: 16, color: SOFT },
});
