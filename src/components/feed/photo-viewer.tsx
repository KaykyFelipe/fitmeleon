import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Platform, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Face } from '@/components/face';
import { ClosedGlass } from '@/components/glass';
import { HiddenLogo } from '@/components/hidden-logo';
import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { useLike } from '@/feed/likes';
import { removeComment } from '@/feed/data';
import { useOpenPerson } from '@/feed/open-person';
import { labelOf, postTone, timeAgo, type Comment, type Post } from '@/feed/post';
import { bareOf, jumpOf, jumpTo, keepIn, miniOf, placeOf, TALK_EDGE, turnedScale, zoomAt } from '@/feed/viewer';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { seekTo } from '@/media/player';
import { isDemo } from '@/profile/demo';
import { useFace } from '@/profile/faces';
import { fonts, GLIDE, MIN_TOUCH, MODALITIES, SHUT, SNAP, THEMES, TIME } from '@/theme';
import { count } from '@/workouts/describe';
import type { Spot } from '@/components/hold/drop';
import { Bubble, ShareUp } from './icons';
import type { Frame } from '@/components/hold/lift';
import { CLIP_BAR, ClipBar, ClipDots } from './clip-bar';
import { FollowButton } from './follow-button';
import { JumpMark } from './jump-mark';
import { LikeChameleon } from './like-chameleon';
import { POST_ICON } from './post-head';
import { PostMenu } from './post-menu';
import { PostTalk } from './post-talk';
import { workoutIcon } from './workout-chip';

/** Quanto puxar a foto para ela voltar ao post, e quanto empurrar para o lado para trocar de foto. */
const LET_GO = 90;
const TURN = 60;
/** Espaço entre uma foto e outra. */
const GAP = 16;
/** Depois de uma pinça, por quanto tempo um toque novo ainda não arrasta a foto, em ms. */
const AFTER_PINCH = 300;
/** Daqui para cima a foto está ampliada. A mola que tira o zoom passa um fio de 1 antes de parar. */
const NEAR = 1.01;
const ZOOM = 2.5;
const MAX_ZOOM = 4;
/** O campo de comentar e o espaço entre as linhas. */
const FIELD = 46;
const LINE = 14;
/** Mais largo que isso, o vídeo ganha o botão de deitar. */
const LYING = 1.2;
/** O fundo é preto nos dois modos, então as cores são sempre as do escuro. */
const INK = '#ffffff';
const SOFT = '#a4a9ae';
const BUTTON = '#1b1c1f';

/** Fica fora das animações: escrita dentro delas, o otimizador do React a tira de lá e o app fecha no celular. */
function between(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

type Props = {
  post: Post;
  uid: string | undefined;
  now: Date;
  /** A foto que está na tela, o lugar dela no post e o canto. */
  index: number;
  from: Frame;
  radius: number;
  /** A foto já está desenhada por cima: a do post pode sumir. */
  onReady: () => void;
  /** A pessoa passou para a outra foto: é ela que fecha de volta no post. */
  onTurn: (index: number) => void;
  onClosed: () => void;
  /** Abre a tela de resposta, ao post ou a um comentário, com o que já foi escrito. */
  onReply: (commentId?: string, text?: string) => void;
  /** Sem ele, o post não sai do app: é só para seguidores. */
  onShare?: () => void;
  /** As opções do post, abertas no ponto tocado. `leave` fecha a foto e só então faz o resto. */
  menu?: (spot: Spot, close: () => void, leave: (then: () => void) => void) => ReactNode;
};

/** A foto na tela inteira, com preto em volta. Voltar e opções em cima, comentar e curtir embaixo; no vídeo, também quem postou e a barra dele. Um toque esconde tudo, puxar devolve ao post. Comentar encolhe a foto e abre o post embaixo dela. */
export function PhotoViewer({ post, uid, now, index, from, radius, onReady, onTurn, onClosed, onReply, onShare, menu }: Props) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [first] = useState(index);
  const [foot, setFoot] = useState<number | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [shown, setShown] = useState(true);
  const [spot, setSpot] = useState<(Spot & { comment?: Comment }) | null>(null);
  /** O post embaixo da foto. `write`: já com o teclado. */
  const [talk, setTalk] = useState<{ write: boolean; open: boolean } | null>(null);
  const [taps, setTaps] = useState(0);
  const [jump, setJump] = useState<{ by: number; at: number; id: number } | null>(null);
  const [lying, setLying] = useState(false);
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
  const start = useSharedValue({ zoom: 1, x: 0, y: 0, held: { x: 0, y: 0 } });
  /** 1 com o dedo na barra do vídeo. */
  const held = useSharedValue(0);
  /** A pessoa quer o vídeo tocando. */
  const wants = useSharedValue(true);
  /** 1 com o post aberto embaixo, e 1 com o teclado dele. */
  const up = useSharedValue(0);
  const typing = useSharedValue(0);
  /** 1 com o vídeo deitado. */
  const turn = useSharedValue(0);
  const axis = useSharedValue<'' | 'x' | 'y' | 'no'>('');
  /** Houve dois dedos neste toque: é zoom, e até tirar o último dedo ele não fecha nem passa a foto. */
  const two = useSharedValue(false);
  /** 1 durante a pinça e logo depois dela: os dedos nunca saem juntos, e o que sobra não pode fechar a foto. */
  const calm = useSharedValue(0);
  /** 1 com os botões escondidos: a foto comprida aparece inteira. */
  const grow = useSharedValue(0);

  // A foto fica no espaço livre acima dos botões. A comprida passa por trás deles, mas nunca da hora nem da última linha.
  const base = Math.max(insets.bottom, 14);
  const places = post.photos.map((p) => {
    const ratio = p.width > 0 && p.height > 0 ? p.width / p.height : from.width / from.height;
    const to = placeOf(ratio, window, insets.top, foot ?? 0, base + (p.video ? CLIP_BAR : FIELD + LINE));
    return { from, to, bare: bareOf(to, ratio, window), covered: to.y + to.height > window.height - (foot ?? 0) + 1 };
  });
  const many = places.length > 1;
  const current = places[index];
  /** Onde a foto está agora: sem os botões, a comprida cresce até aparecer inteira. */
  const stage = shown || talk ? current.to : current.bare;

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
  const person = useOpenPerson(post.authorId);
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
    turn.set(withTiming(0, { duration: TIME.fade }));
    grow.set(withTiming(0, { duration: TIME.fade }));
    up.set(withTiming(0, { duration: TIME.fade }));
    open.set(withTiming(0, { duration: TIME.fade }, () => scheduleOnRN(finish)));
  };
  const show = (next: boolean) => {
    bars.set(withTiming(next ? 1 : 0, { duration: TIME.fade }));
    grow.set(withTiming(next ? 0 : 1, { duration: TIME.fade }));
    setShown(next);
  };
  const lay = (next: boolean) => {
    setLying(next);
    show(!next);
    zoom.set(withTiming(1, { duration: TIME.fade }));
    shift.set(withTiming({ x: 0, y: 0 }, { duration: TIME.fade }));
    turn.set(reduce ? (next ? 1 : 0) : withSpring(next ? 1 : 0, SNAP));
  };
  const talking = talk?.open === true;
  const discuss = (write: boolean) => {
    show(false);
    grow.set(withTiming(0, { duration: TIME.fade }));
    setTalk({ write, open: true });
    zoom.set(withTiming(1, { duration: TIME.fade }));
    shift.set(withTiming({ x: 0, y: 0 }, { duration: TIME.fade }));
    typing.set(0);
    up.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SHUT));
  };
  /** A folha desce, e a foto volta a crescer. */
  const hush = () => {
    setTalk((t) => t && { ...t, open: false });
    show(true);
    const gone = () => setTalk((t) => (t?.open ? t : null));
    up.set(withTiming(0, { duration: TIME.swap }, (ended) => ended && scheduleOnRN(gone)));
  };
  const flip = () => (talking ? hush() : lying ? lay(false) : show(!shown));
  const hop = (by: number) => {
    if (!clip) return;
    const at = jumpTo(player.currentTime, by, player.duration > 0 ? player.duration : clip.durationS);
    seekTo(player, at);
    haptic.tap();
    setJump({ by, at, id: (jump?.id ?? 0) + 1 });
  };

  const hold = (at: Spot) => {
    'worklet';
    start.set({ zoom: zoom.get(), ...shift.get(), held: at });
  };
  /** Solta a foto ampliada sem deixar a borda dela entrar na tela. */
  const rest = () => {
    'worklet';
    const z = Math.max(1, zoom.get());
    zoom.set(withSpring(z, GLIDE));
    shift.set(withSpring(keepIn(stage, shift.get(), z, window), GLIDE));
  };
  /** O arrastar que virou zoom: a foto volta para o meio, sem fechar nem passar. */
  const settle = () => {
    'worklet';
    drag.set(withSpring({ x: 0, y: 0 }, GLIDE));
    page.set(withSpring(index, SNAP));
  };
  const video = clip !== undefined;
  const pull = Gesture.Pan()
    .maxPointers(1)
    .enabled(!lying && !talk)
    .onTouchesDown((e) => two.set(e.numberOfTouches > 1 || calm.get() > 0))
    .onStart((e) => {
      axis.set('');
      hold({ x: e.x, y: e.y });
    })
    .onUpdate((e) => {
      if (two.get()) return;
      if (zoom.get() > NEAR) {
        shift.set({ x: start.get().x + e.translationX, y: start.get().y + e.translationY });
        return;
      }
      // O primeiro aviso chega sem movimento: ainda não dá para saber o lado.
      if (axis.get() === '' && Math.hypot(e.translationX, e.translationY) < 3) return;
      // Só de cima para baixo a foto sai do lugar para fechar.
      if (axis.get() === '') axis.set(Math.abs(e.translationX) > Math.abs(e.translationY) ? (many ? 'x' : 'no') : e.translationY > 0 ? 'y' : 'no');
      if (axis.get() === 'y') drag.set({ x: e.translationX, y: Math.max(0, e.translationY) });
      else if (axis.get() === 'x') {
        const to = index - e.translationX / (window.width + GAP);
        // Na primeira e na última, a foto resiste.
        const inside = Math.max(0, Math.min(places.length - 1, to));
        page.set(inside + (to - inside) * 0.3);
      }
    })
    .onEnd((e, done) => {
      if (two.get() || !done) settle();
      else if (zoom.get() > NEAR) rest();
      else if (axis.get() === 'x') {
        const step = e.translationX < -TURN || e.velocityX < -600 ? 1 : e.translationX > TURN || e.velocityX > 600 ? -1 : 0;
        const next = Math.max(0, Math.min(places.length - 1, index + step));
        page.set(withSpring(next, SNAP));
        if (next !== index) scheduleOnRN(onTurn, next);
      } else if (axis.get() === 'y' && e.translationY > 0 && (e.translationY > LET_GO || e.velocityY > 900)) scheduleOnRN(leave);
      else drag.set(withSpring({ x: 0, y: 0 }, GLIDE));
    });
  const pinch = Gesture.Pinch()
    .enabled(!lying && !talk)
    .onStart((e) => {
      two.set(true);
      calm.set(1);
      settle();
      hold({ x: e.focalX, y: e.focalY });
    })
    .onUpdate((e) => {
      const from = start.get();
      const next = Math.max(0.6, Math.min(MAX_ZOOM, from.zoom * e.scale));
      zoom.set(next);
      shift.set(zoomAt(stage, from, from.zoom, next, from.held, { x: e.focalX, y: e.focalY }));
    })
    .onEnd(() => {
      calm.set(withDelay(AFTER_PINCH, withTiming(0, { duration: 0 })));
      const near = zoom.get() > NEAR;
      rest();
      // Ampliada, a foto passaria por trás dos botões. O vídeo fica com os dele.
      if (!video) scheduleOnRN(show, !near);
    });
  const twice = Gesture.Tap()
    .numberOfTaps(2)
    .enabled(!talk)
    .maxDelay(220)
    .onEnd((e) => {
      // Deitado, a esquerda do vídeo fica no alto.
      const by = video ? jumpOf(lying ? e.y / window.height : e.x / window.width) : 0;
      if (by !== 0) {
        scheduleOnRN(hop, by);
        return;
      }
      if (lying) return;
      const near = zoom.get() > NEAR;
      const finger = { x: e.x, y: e.y };
      zoom.set(withSpring(near ? 1 : ZOOM, GLIDE));
      shift.set(withSpring(near ? { x: 0, y: 0 } : keepIn(stage, zoomAt(stage, { x: 0, y: 0 }, 1, ZOOM, finger, finger), ZOOM, window), GLIDE));
      if (!video) scheduleOnRN(show, near);
    });
  const once = Gesture.Tap().onEnd(() => scheduleOnRN(flip));
  const touch = Gesture.Race(Gesture.Simultaneous(pinch, pull), Gesture.Exclusive(twice, once));

  const back = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * (1 - Math.min(0.6, Math.hypot(drag.get().x, drag.get().y) / 400)) }));
  const controls = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * bars.get() * (1 - Math.min(1, Math.hypot(drag.get().x, drag.get().y) / 90)) }));

  // Com o dedo na barra do vídeo, só ela e a imagem ficam.
  const aside = useAnimatedStyle(() => ({ opacity: 1 - held.get() }));

  const color = postTone(post.type, post.attachment, THEMES.dark);
  // Entre um botão e outro, o toque é da foto.
  const touchable = shown ? styles.through : styles.off;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => (spot ? setSpot(null) : talking ? hush() : leave())}>
      <StatusBar style="light" hidden={lying} />
      <ClosedGlass>
        <GestureHandlerRootView style={styles.fill} accessibilityViewIsModal>
          <Animated.View style={[StyleSheet.absoluteFill, styles.back, back]} />
          <GestureDetector gesture={touch}>
            <View style={StyleSheet.absoluteFill} collapsable={false}>
              {/* Só as vizinhas ficam prontas: dez fotos grandes de uma vez pesam. */}
              {post.photos.map((p, i) => (Math.abs(i - index) > 1 ? null : (
                <Picture key={p.url} url={p.url} player={i === index && p.video ? player : null} label={many ? `${p.video ? 'Vídeo' : 'Foto'} ${i + 1} de ${places.length}` : p.video ? 'Vídeo do post' : 'Foto do post'} i={i} active={i === index} place={places[i]} radius={radius} onDrawn={() => i === first && setDrawn(true)} {...{ open, page, drag, zoom, shift, turn, up, typing, grow }} top={insets.top} />
              )))}
            </View>
          </GestureDetector>

          {jump && <JumpMark key={jump.id} by={jump.by} middle={lying ? (jump.by > 0 ? window.height * 0.85 : window.height * 0.15) : current.to.y + current.to.height / 2} />}

          <View style={[styles.head, { top: insets.top + 4 }, touchable]} aria-hidden={!shown}>
            <Animated.View style={[styles.row, styles.through, controls]}>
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
            <Animated.View style={[styles.through, { paddingBottom: base }, controls]}>
              <Animated.View style={[styles.stack, styles.through, video && current.covered && styles.over, aside]}>
                {video && (
                  <>
                    <View style={styles.who}>
                      <Tap style={[styles.face, { borderColor: color }]} onPress={() => leave(person)} accessibilityLabel={`Perfil de ${post.name}`}>
                        <Face name={post.name} url={face} size={37} ground={BUTTON} ink={INK} />
                      </Tap>
                      <View style={styles.names}>
                        <View style={styles.kind}>
                          <Text style={styles.name} numberOfLines={1} onPress={() => leave(person)} suppressHighlighting>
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
                      <FollowButton id={post.authorId} name={post.name} uid={uid} dark small />
                    </View>
                    {post.text !== '' && (
                      <Text style={styles.text} numberOfLines={3}>
                        {post.text}
                      </Text>
                    )}
                  </>
                )}
                <View style={[styles.actions, styles.through]}>
                  <View style={styles.wide}>
                    <Tap style={styles.pill} onPress={() => discuss(false)} accessibilityLabel={`Comentar. ${count(post.comments, 'comentário', 'comentários')}`}>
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
                      <Text style={styles.number}>{formatNumber(post.likes)}</Text>
                    </Tap>
                  </View>
                  {onShare && (
                    <Tap style={[styles.pill, styles.square]} onPress={onShare} accessibilityLabel="Compartilhar">
                      <ShareUp size={20} color={INK} />
                    </Tap>
                  )}
                </View>
              </Animated.View>
              {clip ? (
                <ClipBar key={clip.url} player={player} seconds={clip.durationS} held={held} wants={wants} jump={jump} onTurn={current.to.width > current.to.height * LYING ? () => lay(true) : undefined} />
              ) : (
                <Tap style={styles.write} onPress={() => discuss(Platform.OS !== 'android')} accessibilityLabel="Escrever um comentário">
                  <Text style={styles.hint} maxFontSizeMultiplier={1.3}>
                    Escreva um comentário
                  </Text>
                </Tap>
              )}
            </Animated.View>
          </View>
          {talk && clip && <ClipDots key={clip.url} player={player} wants={wants} up={up} typing={typing} />}
          {talk && (
            <PostTalk
              post={post}
              uid={uid}
              now={now}
              up={up}
              typing={typing}
              write={talk.write}
              onClose={hush}
              onReply={(id, text) => leave(() => onReply(id, text))}
              onConversation={(c) => leave(() => router.push({ pathname: '/post/[id]', params: { id: post.id, c } }))}
              onShare={onShare}
              onMenu={menu && ((e, comment) => setSpot({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, comment }))}
            />
          )}
          {spot && !spot.comment && menu?.(spot, () => setSpot(null), leave)}
          {spot?.comment && <CommentMenu spot={spot} comment={spot.comment} post={post} uid={uid} onClosed={() => setSpot(null)} />}
          <HiddenLogo over />
        </GestureHandlerRootView>
      </ClosedGlass>
    </Modal>
  );
}

/** As opções de um comentário, na mesma janela da foto. */
function CommentMenu({ spot, comment, post, uid, onClosed }: { spot: Spot; comment: Comment; post: Post; uid: string | undefined; onClosed: () => void }) {
  const me = isDemo() ? 'eu' : uid;
  const mine = comment.authorId === me;
  const erase = () => void removeComment(post.id, comment).catch(() => notify('Não deu para excluir. Tente de novo em instantes.', { bad: true }));
  return (
    <PostMenu inside spot={spot} target={{ postId: post.id, commentId: comment.id, authorId: comment.authorId, name: comment.name }} uid={uid ?? ''} mine={mine} canDelete={mine || post.authorId === me} onLeave={() => {}} onClosed={onClosed} onDelete={erase} />
  );
}

type PictureProps = {
  url: string;
  label: string;
  /** Só no vídeo que está na tela. */
  player: VideoPlayer | null;
  i: number;
  /** É a que está na tela. */
  active: boolean;
  place: { from: Frame; to: Frame; bare: Frame };
  radius: number;
  onDrawn: () => void;
  open: SharedValue<number>;
  page: SharedValue<number>;
  drag: SharedValue<Spot>;
  zoom: SharedValue<number>;
  shift: SharedValue<Spot>;
  turn: SharedValue<number>;
  up: SharedValue<number>;
  typing: SharedValue<number>;
  grow: SharedValue<number>;
  /** A altura da hora do celular. */
  top: number;
};

function Picture({ url, label, player, i, active, place, radius, onDrawn, open, page, drag, zoom, shift, turn, up, typing, grow, top }: PictureProps) {
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const { from, to, bare } = place;
  // O lugar vai à parte e só muda ao abrir e fechar: junto do resto, arrastar e ampliar fariam o Android calcular a tela de novo a cada quadro.
  const spot = useAnimatedStyle(() => {
    // Sem movimento, a foto já aparece no lugar final e só clareia.
    const k = reduce ? 1 : open.get();
    const g = grow.get();
    return {
      left: between(from.x, to.x, k),
      top: between(from.y, between(to.y, bare.y, g), k),
      width: between(from.width, to.width, k),
      height: between(from.height, between(to.height, bare.height, g), k),
    };
  });
  const style = useAnimatedStyle(() => {
    const t = open.get();
    const { x, y } = active ? drag.get() : { x: 0, y: 0 };
    const z = active ? zoom.get() : 1;
    const lie = active ? turn.get() : 0;
    const k = active ? up.get() : 0;
    const small = miniOf(to, top, window.height * between(TALK_EDGE.calm, TALK_EDGE.typing, typing.get()));
    return {
      // A vizinha espera fora da tela, e só existe com a foto já aberta.
      opacity: active ? (reduce ? t : 1) : t > 0.95 && up.get() === 0 ? 1 : 0,
      borderRadius: Math.max(0, between(radius, 0, reduce ? 1 : t)),
      transform: [
        { translateX: (i - page.get()) * (window.width + GAP) + x + (active ? shift.get().x : 0) },
        { translateY: y + (active ? shift.get().y : 0) + lie * (window.height / 2 - to.y - to.height / 2) + k * small.y },
        { rotate: `${90 * lie}deg` },
        { scale: z * (1 - Math.min(0.25, Math.hypot(x, y) / 1200)) * between(1, turnedScale(to, window), lie) * between(1, small.scale, k) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.picture, spot, style]} accessible accessibilityRole="image" accessibilityLabel={label} aria-hidden={!active}>
      {/* O toque fica com a tela: no navegador, a imagem se deixaria arrastar como arquivo. */}
      <Image source={url} style={styles.still} contentFit="cover" cachePolicy="memory-disk" onDisplay={onDrawn} />
      {player && <VideoView player={player} style={[StyleSheet.absoluteFill, styles.clip]} contentFit="cover" nativeControls={false} surfaceType="textureView" />}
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
  through: { pointerEvents: 'box-none' },
  off: { pointerEvents: 'none' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  stack: { paddingTop: LINE, paddingHorizontal: 16, gap: LINE },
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
  write: { minHeight: FIELD, marginTop: LINE, marginHorizontal: 16, borderRadius: FIELD / 2, justifyContent: 'center', paddingHorizontal: 22, backgroundColor: '#242629' },
  hint: { fontFamily: fonts.body, fontSize: 16, color: SOFT },
});
