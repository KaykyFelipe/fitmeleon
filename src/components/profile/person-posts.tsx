import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { PostCard } from '@/components/feed/post-card';
import { ActivityLook } from '@/components/workouts/activity-row';
import { ActivityList } from '@/components/workouts/activity-list';
import { Tap } from '@/components/tap';
import { PAGE_POSTS, usePersonPosts, type Reach } from '@/feed/data';
import { lineOf, postedActivities, type Post } from '@/feed/post';
import { openOnce } from '@/lib/leave';
import { fonts, themed, useTheme } from '@/theme';
import { Camouflage } from './camouflage';
import { useCard } from './card';

/** Um recado no lugar do que a aba mostraria. */
export function Note({ title, text }: { title: string; text?: string }) {
  const card = useCard();
  const styles = useStyles();
  return (
    <View style={[card.box, styles.note]}>
      <Text style={styles.title}>{title}</Text>
      {text && <Text style={[card.text, styles.center]}>{text}</Text>}
    </View>
  );
}

type Props = { id: string | undefined; reach: Reach; uid: string | undefined; now: Date };

/** As atividades de outra pessoa são os treinos que ela postou. Tocar abre o post. */
function Posted({ posts, now, more, name }: { posts: Post[]; now: Date; more: boolean; name: string }) {
  const byId = new Map(posts.map((p) => [p.id, p]));
  return (
    <ActivityList
      activities={postedActivities(posts)}
      now={now}
      empty={more ? <></> : <Camouflage mode="waiting" title={`${name} ainda não postou treinos`} />}
      row={(activity, _, dated) => {
        const attachment = byId.get(activity.id)?.attachment;
        return (
          <Tap key={activity.id} onPress={() => openOnce({ pathname: '/post/[id]', params: { id: activity.id } })} accessibilityHint="Abre o post">
            <ActivityLook activity={activity} now={now} dated={dated} line={attachment ? lineOf(attachment) : ''} />
          </Tap>
        );
      }}
    />
  );
}

/** O que uma pessoa postou: a aba Posts ou, com `workouts`, só os treinos, na aba Atividades do perfil dos outros. */
export function PersonPosts({ id, reach, uid, now, name = '', workouts = false }: Props & { /** De quem é, no perfil dos outros. */ name?: string; workouts?: boolean }) {
  const { colors } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const [size, setSize] = useState(PAGE_POSTS);
  const { posts, more } = usePersonPosts(id, reach, uid, size);
  if (posts.status === 'loading' && id) return <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando os posts" />;
  if (posts.status === 'error') return <Note title="Não deu para carregar os posts" text="Confira a internet." />;
  const list = posts.status === 'ready' ? posts.value : [];
  return (
    <>
      {workouts ? (
        <Posted posts={list} now={now} more={more} name={name} />
      ) : list.length === 0 ? (
        reach === 'mine' ? (
          <Camouflage mode="waiting" title="Falta a sua primeira cor" text="Cada post tem a cor do seu treino." action={{ label: 'Fazer o primeiro post', onPress: () => router.push('/novo-post') }} />
        ) : (
          <Camouflage mode="waiting" title={`${name} ainda não mostrou as cores`} text="Os posts aparecem aqui." />
        )
      ) : (
        <View style={styles.posts}>
          {list.map((post) => (
            <PostCard key={post.id} post={post} uid={uid} now={new Date(Math.max(now.getTime(), post.at.getTime()))} />
          ))}
        </View>
      )}
      {more && (
        <Tap style={card.outline} onPress={() => setSize(size + PAGE_POSTS)}>
          <Text style={card.outlineText}>Ver mais</Text>
        </Tap>
      )}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  note: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  title: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text, textAlign: 'center' },
  center: { textAlign: 'center' },
  loading: { marginTop: 48 },
  /** Os posts vão de uma borda à outra da tela, como no Início. */
  posts: { marginHorizontal: -16, marginTop: -14 },
}));
