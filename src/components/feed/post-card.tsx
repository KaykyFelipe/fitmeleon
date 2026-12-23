import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Dialog, DialogOption } from '@/components/dialog';
import { Wire } from '@/components/neon';
import { Cta, type IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { SplitsCard } from '@/components/workouts/run/splits-card';
import { deletePost, useEnergy } from '@/feed/data';
import { energy, labelOf, shareText, timeAgo, type Post } from '@/feed/post';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { isDemo } from '@/profile/demo';
import { colors, fonts, MIN_TOUCH, mix, MODALITIES, SPRING, type PostType } from '@/theme';
import { count } from '@/workouts/describe';
import { copyToPlan } from '@/workouts/plan-store';
import { chooseSport } from '@/workouts/sport';
import { Avatar, AVATAR } from './avatar';
import { PostMedia } from './post-media';
import { PostMenu } from './post-menu';

export const POST_ICON: Record<PostType, IconName> = { ...MODALITY_ICON, meal: 'silverware-fork-knife', progress: 'trending-up' };
const canShare = Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof navigator.share === 'function');

/** Dar energia: o raio se enche na cor do post e pula. */
function Energy({ on, likes, color, onPress }: { on: boolean; likes: number; color: string; onPress: () => void }) {
  const reduce = useReduceMotion();
  const pop = useSharedValue(1);
  const jump = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  return (
    <Tap
      style={styles.action}
      onPress={() => {
        if (!on) haptic.success();
        if (!on && !reduce) pop.set(withSequence(withTiming(0.6, { duration: 70 }), withSpring(1, { ...SPRING, damping: 8 })));
        onPress();
      }}
      accessibilityLabel={`${on ? 'Tirar a energia' : 'Dar energia'}. ${energy(likes)}`}
      accessibilityState={{ selected: on }}>
      <Animated.View style={jump}>
        <MaterialCommunityIcons name={on ? 'lightning-bolt' : 'lightning-bolt-outline'} size={24} color={on ? color : colors.textSecondary} />
      </Animated.View>
      {likes > 0 && <Text style={[styles.actionText, on && styles.lit]}>{likes.toLocaleString('pt-BR')}</Text>}
    </Tap>
  );
}

type Props = {
  post: Post;
  uid: string | undefined;
  now: Date;
  /** Na tela do post: o texto é maior e tocar nele não abre nada. */
  open?: boolean;
  onDeleted?: () => void;
  /** Tempo até o fio acender. */
  delay?: number;
};

/** Um post: foto com aro, fio de neon na cor do que foi feito e o conteúdo ao lado. */
export function PostCard({ post, uid, now, open = false, onDeleted, delay = 0 }: Props) {
  const { type, attachment } = post;
  const { color } = MODALITIES[type];
  const light = mix(color, '#ffffff', 0.18);
  const mine = post.authorId === (isDemo() ? 'eu' : uid);
  const { on, toggle } = useEnergy(post, uid);
  const [spark, setSpark] = useState(0);
  const [menu, setMenu] = useState(false);
  const [splits, setSplits] = useState(false);
  const [copy, setCopy] = useState<'busy' | 'done' | 'full' | 'demo' | 'error' | null>(null);
  const detail = [attachment?.title, post.place].filter((d) => d && d !== MODALITIES[type].label).join(' · ');
  const label = labelOf(type, MODALITIES, attachment);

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
  const seePlans = () => {
    setCopy(null);
    chooseSport('gym');
    router.navigate('/treinos');
  };

  const own =
    type === 'gym' && attachment && attachment.exercises.length > 0
      ? { label: 'Copiar treino', press: copyWorkout }
      : type === 'run' && attachment && attachment.splits.length > 0
        ? { label: splits ? 'Fechar splits' : 'Ver splits', press: () => setSplits(!splits) }
        : null;

  const words = (
    <>
      <View style={styles.type}>
        <MaterialCommunityIcons name={POST_ICON[type]} size={15} color={light} />
        <Text style={[styles.typeText, { color: light }]} numberOfLines={1}>
          {label}
          {detail !== '' && ` · ${detail}`}
        </Text>
      </View>
      {post.text !== '' && <Text style={[styles.text, open && styles.large]}>{post.text}</Text>}
    </>
  );

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <Avatar name={post.name} color={color} />
        <Wire color={color} spark={spark} delay={delay} style={styles.wire} />
      </View>
      <View style={styles.content}>
        <View style={styles.head}>
          <Text style={styles.name} numberOfLines={1}>
            {post.name}
            <Text style={styles.time}> · {timeAgo(post.at, now)}</Text>
          </Text>
          {post.visibility === 'followers' && <MaterialCommunityIcons name="account-multiple-outline" size={15} color={colors.textSecondary} accessibilityLabel="Só seguidores" />}
          <View style={styles.flex} />
          <Tap style={styles.more} onPress={() => setMenu(true)} accessibilityLabel={`Opções do post de ${post.name}`}>
            <MaterialCommunityIcons name="dots-horizontal" size={21} color={colors.textSecondary} />
          </Tap>
        </View>
        {show ? (
          <Tap onPress={show} accessibilityHint="Abre o post">
            {words}
          </Tap>
        ) : (
          words
        )}
        <View style={styles.media}>
          <PostMedia attachment={attachment} photos={post.photos} color={color} />
        </View>
        <View style={styles.actions}>
          <Energy
            on={on}
            likes={post.likes}
            color={color}
            onPress={() => {
              if (!on) setSpark(spark + 1);
              toggle();
            }}
          />
          <Tap style={styles.action} onPress={show} disabled={!show} accessibilityLabel={`Comentar. ${count(post.comments, 'comentário', 'comentários')}`}>
            <MaterialCommunityIcons name="comment-outline" size={21} color={colors.textSecondary} />
            {post.comments > 0 && <Text style={styles.actionText}>{post.comments.toLocaleString('pt-BR')}</Text>}
          </Tap>
          {/* O que é só para seguidores não sai do app pela mão de outra pessoa. */}
          {canShare && (mine || post.visibility === 'public') && (
            <Tap style={styles.action} onPress={() => void Share.share({ message: shareText(post, label) }).catch(() => {})} accessibilityLabel="Compartilhar">
              <MaterialCommunityIcons name="export-variant" size={21} color={colors.textSecondary} />
            </Tap>
          )}
          <View style={styles.flex} />
          {own && (
            <Tap style={styles.own} onPress={own.press}>
              <Text style={[styles.ownText, { color: light }]}>{copy === 'busy' ? 'Copiando' : own.label}</Text>
            </Tap>
          )}
        </View>
        {splits && attachment && (
          <Animated.View entering={FadeIn.duration(180)} style={styles.splits}>
            <SplitsCard kind={attachment.kind ?? 'run'} splits={attachment.splits} color={color} />
          </Animated.View>
        )}
      </View>

      {menu && uid !== undefined && (
        <PostMenu
          target={{ postId: post.id, authorId: post.authorId, name: post.name }}
          uid={uid}
          mine={mine}
          onClose={() => setMenu(false)}
          onDelete={async () => {
            await deletePost(uid, post);
            onDeleted?.();
          }}
        />
      )}
      {copy && copy !== 'busy' && (
        <Dialog
          title={{ done: 'Treino copiado', full: 'Suas fichas estão cheias', demo: 'Dados de exemplo ligados', error: 'Não deu para copiar' }[copy]}
          text={
            {
              done: `Virou uma ficha de Musculação, com ${count(attachment?.exercises.length ?? 0, 'exercício', 'exercícios')}. As cargas são as suas: elas vêm do seu histórico.`,
              full: 'Cabem sete fichas de Musculação. Apague uma para copiar este treino.',
              demo: 'Nada é gravado com os dados de exemplo.',
              error: 'Confira a internet e tente de novo.',
            }[copy]
          }
          onClose={() => setCopy(null)}>
          {copy === 'done' || copy === 'full' ? <Cta label="Ver minhas fichas" color={color} onPress={seePlans} /> : null}
          <DialogOption label="Fechar" onPress={() => setCopy(null)} />
        </Dialog>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  side: { width: AVATAR, alignItems: 'center', gap: 13, paddingTop: 4 },
  wire: { flex: 1, minHeight: 18, marginBottom: 6 },
  content: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 24 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15.5, lineHeight: 21, color: colors.text },
  time: { fontFamily: fonts.body, color: colors.textSecondary },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -10, marginRight: -11, alignItems: 'center', justifyContent: 'center' },
  type: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  typeText: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.text, marginTop: 6 },
  large: { fontSize: 19, lineHeight: 26 },
  media: { marginTop: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: -9 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: MIN_TOUCH, height: MIN_TOUCH, paddingHorizontal: 9 },
  actionText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  lit: { color: colors.text },
  own: { height: MIN_TOUCH, justifyContent: 'center', paddingLeft: 8 },
  ownText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
  splits: { marginTop: 4, marginBottom: 10 },
});
