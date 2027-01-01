import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref, type RefObject } from 'react';
import { Platform, Share, Text, View, type GestureResponderEvent } from 'react-native';

import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { deletePost } from '@/feed/data';
import { useLike } from '@/feed/likes';
import { useOpenPerson } from '@/feed/open-person';
import { labelOf, postTone, shareText, type Post } from '@/feed/post';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { openOnce } from '@/lib/leave';
import { isDemo } from '@/profile/demo';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { count } from '@/workouts/describe';
import { copyToPlan } from '@/workouts/plan-store';
import { chooseSport } from '@/workouts/sport';
import { Avatar, AVATAR } from './avatar';
import { Held } from './held';
import { Bubble, ShareUp } from './icons';
import type { Frame } from '@/components/hold/lift';
import { LikeChameleon } from './like-chameleon';
import { PhotoViewer } from './photo-viewer';
import { OpenPost } from './open-post';
import { PostHead } from './post-head';
import { PostMedia, RADIUS } from './post-media';
import { PostMenu } from './post-menu';
import { Replies } from './replies';
import { MyWorkoutSheet } from './my-workout-sheet';
import { workoutIcon } from './workout-chip';
import { WorkoutSheet } from './workout-sheet';

const GAP = 10;
/** A fileira de fotos corre de uma borda à outra do post. */
const OPEN_BLEED = { left: GAP, right: GAP };
const BLEED = { left: AVATAR + GAP * 2, right: GAP };
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

type Props = {
  post: Post;
  uid: string | undefined;
  now: Date;
  /** Na tela do post: legenda e mídia na largura toda, e tocar nele não abre nada. */
  open?: boolean;
  /** Abre as opções do post pelo "…" do topo da tela. */
  handle?: Ref<PostHandle>;
  /** Continua no comentário de baixo: a linha liga os dois, e não há divisão entre eles. */
  linked?: boolean;
  /** Na tela do post, comentar é no campo dela. */
  onReply?: () => void;
  onDeleted?: () => void;
};

/** Um post da lista contínua, nas medidas do X: foto com aro, conteúdo ao lado e uma linha fina embaixo. */
export function PostCard({ post, uid, now, open = false, linked = false, handle, onReply, onDeleted }: Props) {
  const theme = useTheme();
  const { modalities } = theme;
  const { type, attachment } = post;
  const color = postTone(type, attachment, theme);
  const mine = post.authorId === (isDemo() ? 'eu' : uid);
  const media = useRef<ComponentRef<typeof View>>(null);
  const [seeing, setSeeing] = useState(false);
  const [photo, setPhoto] = useState<{ index: number; from: Frame; ready: boolean } | null>(null);
  const [copy, setCopy] = useState<'busy' | 'done' | 'full' | 'demo' | 'error' | null>(null);

  const show = open ? undefined : () => router.push({ pathname: '/post/[id]', params: { id: post.id } });
  const copyWorkout = async () => {
    if (!attachment || copy === 'busy') return;
    if (isDemo() || !uid) return setCopy('demo');
    setCopy('busy');
    try {
      setCopy((await copyToPlan(uid, attachment.title, attachment.exercises)) ? 'done' : 'full');
    } catch {
      setCopy('error');
    }
  };
  const copyMessage =
    copy && copy !== 'busy'
      ? {
          done: `Virou uma ficha de Musculação, com ${count(attachment?.exercises.length ?? 0, 'exercício', 'exercícios')}. As cargas são as suas: elas vêm do seu histórico.`,
          full: 'Cabem sete fichas de Musculação. Apague uma para copiar este treino.',
          demo: 'Nada é gravado com os dados de exemplo.',
          error: 'Não deu para copiar. Confira a internet e tente de novo.',
        }[copy]
      : null;
  const leaveWorkout = () => {
    setSeeing(false);
    setCopy(null);
  };
  const seePlans = () => {
    leaveWorkout();
    chooseSport('gym');
    router.navigate('/treinos');
  };

  const plans =
    type === 'gym' && attachment && attachment.exercises.length > 0
      ? { state: copy === 'busy' ? ('busy' as const) : copy === 'done' || copy === 'full' ? ('plans' as const) : ('idle' as const), message: copyMessage, onPress: copyWorkout, onPlans: seePlans }
      : undefined;

  const target = { postId: post.id, authorId: post.authorId, name: post.name };
  const reply = onReply ?? (() => openOnce({ pathname: '/responder/[id]', params: { id: post.id } }));
  // O que é só para seguidores não sai do app pela mão de outra pessoa.
  const share = canShare && (mine || post.visibility === 'public') ? () => void Share.share({ message: shareText(post, labelOf(type, modalities, attachment)) }).catch(() => {}) : undefined;
  const look = { post, uid, now, open };
  return (
    <>
      <Held
        target={target}
        uid={uid}
        mine={mine}
        media={{
          box: media,
          radius: RADIUS,
          preview: (width) => <PostMedia route={attachment?.route ?? []} photos={post.photos} color={color} width={width} snug />,
        }}
        preview={(width) => (
          <>
            <PostBody {...look} mediaWidth={width - (open ? GAP * 2 : AVATAR + GAP * 3)} linked={post.comments > 0} last />
            {post.comments > 0 && <Replies post={post} uid={uid} now={now} />}
          </>
        )}
        onOpen={show}
        remove={() => deletePost(uid ?? '', post)}
        onDeleted={onDeleted}
        over={(erase) =>
          photo &&
          post.photos[photo.index] && (
            <PhotoViewer
              post={post}
              uid={uid}
              now={now}
              index={photo.index}
              from={photo.from}
              radius={RADIUS}
              onReady={() => setPhoto({ ...photo, ready: true })}
              onTurn={(index) => setPhoto({ ...photo, index })}
              onClosed={() => setPhoto(null)}
              onReply={(c, texto) => openOnce({ pathname: '/responder/[id]', params: { id: post.id, ...(c && { c }), ...(texto && { texto }) } })}
              onShare={share}
              menu={
                uid || isDemo()
                  ? (spot, close, leave) => <PostMenu inside spot={spot} target={target} uid={uid ?? ''} mine={mine} onLeave={() => {}} onClosed={close} onDelete={() => leave(erase)} />
                  : undefined
              }
            />
          )
        }>
        {({ menu, tapped }) => (
          <PostBody
            {...look}
            handle={handle}
            linked={linked}
            media={media}
            onMenu={menu}
            tapped={tapped}
            onOpen={show}
            onReply={reply}
            onShare={share}
            away={photo?.ready ? photo.index : undefined}
            onMoved={(from) => setPhoto((p) => (p && (Math.abs(p.from.x - from.x) > 1 || Math.abs(p.from.y - from.y) > 1 || p.from.width !== from.width) ? { ...p, from } : p))}
            onPhoto={(index, from) => setPhoto({ index, from, ready: false })}
            onWorkout={() => setSeeing(true)}
          />
        )}
      </Held>
      {/* Fora da área de toque: o que se toca nela não abre o post. */}
      {seeing &&
        attachment &&
        (mine ? (
          <MyWorkoutSheet uid={uid} postId={post.id} attachment={attachment} color={color} copy={plans} onClose={leaveWorkout} />
        ) : (
          <WorkoutSheet attachment={attachment} color={color} copy={plans} onClose={leaveWorkout} />
        ))}
    </>
  );
}

export type PostHandle = { menu: (e: GestureResponderEvent) => void };

type BodyProps = Pick<Props, 'post' | 'uid' | 'now' | 'open' | 'linked'> & {
  handle?: Ref<PostHandle>;
  /** Sem divisão embaixo: é o cartão levantado. */
  last?: boolean;
  /** Largura da foto ou do mapa, quando já se sabe. */
  mediaWidth?: number;
  media?: RefObject<ComponentRef<typeof View> | null>;
  tapped?: (run?: () => void) => (() => void) | undefined;
  onMenu?: (e: GestureResponderEvent) => void;
  onOpen?: () => void;
  onReply?: () => void;
  onShare?: () => void;
  onPhoto?: (index: number, from: Frame) => void;
  onMoved?: (at: Frame) => void;
  /** A foto que está aberta na tela inteira. */
  away?: number;
  onWorkout?: () => void;
};

/** O desenho do post. A lista e o cartão levantado mostram o mesmo. */
function PostBody({ post, uid, now, open = false, linked = false, last = false, handle, media, mediaWidth, tapped = (run) => run, onMenu, onOpen, onReply, onShare, onPhoto, onMoved, away, onWorkout }: BodyProps) {
  const theme = useTheme();
  const { colors, lift, modalities } = theme;
  const styles = useStyles();
  const { type, attachment, photos } = post;
  const color = postTone(type, attachment, theme);
  const light = lift(color, 0.18);
  const mine = post.authorId === (isDemo() ? 'eu' : uid);
  const { on, toggle } = useLike({ postId: post.id, likes: post.likes }, uid);
  const [taps, setTaps] = useState(0);
  const person = useOpenPerson(post.authorId);
  const label = labelOf(type, modalities, attachment);
  const route = attachment?.route ?? [];
  const words = (
    <>
      {post.text !== '' && <Text style={[styles.text]}>{post.text}</Text>}
      {post.place && (
        <View style={styles.place}>
          <MaterialCommunityIcons name="map-marker-outline" size={15} color={colors.textSecondary} />
          <Text style={styles.placeText} numberOfLines={1}>
            {post.place}
          </Text>
        </View>
      )}
    </>
  );

  useImperativeHandle(handle, () => ({ menu: (e) => onMenu?.(e) }), [onMenu]);

  if (open) {
    return (
      <View style={[styles.open, !last && styles.end]}>
        <OpenPost {...{ post, uid, onReply, onShare, onWorkout }}>
          {photos.length > 0 || route.length > 0 ? <PostMedia box={media} route={route} photos={photos} color={color} width={mediaWidth} tapped={tapped} onPhoto={onPhoto} onMoved={onMoved} away={away} bleed={OPEN_BLEED} /> : null}
        </OpenPost>
      </View>
    );
  }

  // O post inteiro abre ao toque. Para o leitor de tela, quem abre é o texto: um botão só esconderia os de dentro.
  return (
    <Pressable style={({ pressed }) => [styles.row, !linked && !last && styles.end, pressed && onOpen && styles.pressed]} onPress={tapped(onOpen)} accessible={false}>
      <View style={styles.side}>
        <Avatar id={post.authorId} name={post.name} color={color} onPress={tapped(person)} />
        {linked && <View style={styles.link} />}
      </View>
      <View style={styles.content}>
        <View style={styles.head}>
          <PostHead post={post} now={now} tapped={tapped} />
          <Tap style={styles.more} onPress={onMenu} accessibilityLabel={`Opções do post de ${post.name}`}>
            <MaterialCommunityIcons name="dots-horizontal" size={21} color={colors.textSecondary} />
          </Tap>
        </View>
        {onOpen ? (
          <Pressable onPress={tapped(onOpen)} accessibilityRole="button" accessibilityHint="Abre o post e os comentários">
            {words}
          </Pressable>
        ) : (
          words
        )}
        {(photos.length > 0 || route.length > 0) && (
          <View style={[styles.media, photos.length > 2 && post.text === '' && !post.place && styles.clear]}>
            <PostMedia box={media} route={route} photos={photos} color={color} width={mediaWidth} tapped={tapped} onPhoto={onPhoto} onMoved={onMoved} away={away} bleed={BLEED} />
          </View>
        )}
        <View style={styles.actions}>
          <Tap
            style={styles.action}
            hitSlop={3}
            onPress={() => {
              if (!on) haptic.success();
              setTaps(taps + 1);
              toggle();
            }}
            accessibilityLabel={`${on ? 'Descurtir' : 'Curtir'}. ${count(post.likes, 'curtida', 'curtidas')}`}
            accessibilityState={{ selected: on }}>
            <LikeChameleon on={on} taps={taps} size={23} />
            <Text style={[styles.actionText, on && styles.lit]}>{formatNumber(post.likes)}</Text>
          </Tap>
          <Tap
            style={styles.action}
            hitSlop={3}
            onPress={onReply}
            accessibilityLabel={`Comentar. ${count(post.comments, 'comentário', 'comentários')}`}>
            <Bubble size={17.5} />
            {post.comments > 0 && <Text style={styles.actionText}>{formatNumber(post.comments)}</Text>}
          </Tap>
          {canShare && (mine || post.visibility === 'public') && (
            <Tap style={styles.action} hitSlop={3} onPress={onShare} accessibilityLabel="Compartilhar">
              <ShareUp size={17.5} />
            </Tap>
          )}
          <View style={styles.flex} />
          {attachment && (
            <Tap hitSlop={{ top: 8, bottom: 8 }} onPress={onWorkout} accessibilityLabel={`Ver treino: ${attachment.title || label}`}>
              <View style={[styles.workout, { borderColor: `${color}99` }]}>
                <MaterialCommunityIcons name={workoutIcon(attachment)} size={14} color={light} />
                <Text style={[styles.workoutText, { color: light }]}>Ver treino</Text>
              </View>
            </Tap>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row', gap: GAP, paddingHorizontal: GAP, paddingTop: 12, paddingBottom: 1, width: '100%', maxWidth: 560, alignSelf: 'center',
  },
  open: { paddingHorizontal: GAP, paddingTop: 12, paddingBottom: 3, width: '100%', maxWidth: 560, alignSelf: 'center' },
  end: { borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  link: { flex: 1, width: 2, borderRadius: 1, marginTop: 7, marginBottom: -7, backgroundColor: colors.thread },
  pressed: { backgroundColor: colors.pressed },
  side: { width: AVATAR, alignItems: 'center', paddingTop: 2 },
  content: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 21 },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -12, marginRight: -11, alignItems: 'center', justifyContent: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3, marginLeft: -2 },
  placeText: { flexShrink: 1, fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.text, marginTop: 1 },
  media: { marginTop: 10 },
  /** Sem texto, a fileira começa embaixo da foto de quem postou, e não passa por cima dela. */
  clear: { marginTop: AVATAR - 13 },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: -7, gap: 6 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 42, paddingHorizontal: 7 },
  actionText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  lit: { color: colors.text },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1 },
  workoutText: { fontFamily: fonts.bodySemiBold, fontSize: 13 },
}));
