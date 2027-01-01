import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Spot } from '@/components/hold/drop';
import { Pressable } from '@/components/pressable';
import { Camouflage } from '@/components/profile/camouflage';
import { PersonMenu } from '@/components/profile/person-menu';
import { Note, PersonPosts } from '@/components/profile/person-posts';
import { ProfileHeader } from '@/components/profile/profile-header';
import { ScreenHeader } from '@/components/profile/screen-header';
import { SlidingTabs } from '@/components/sliding-tabs';
import { useBlocks } from '@/feed/data';
import { useFollowerCount, useFollows } from '@/feed/follows';
import { PersonHere } from '@/feed/open-person';
import { usePerson, usePostCount } from '@/feed/person';
import { useDemoFeed } from '@/feed/demo';
import { useAuth } from '@/lib/auth';
import { useClose } from '@/lib/leave';
import { useClock } from '@/lib/now';
import { useDemo } from '@/profile/demo';
import { MIN_TOUCH, themed, useTheme } from '@/theme';

const TABS = ['Posts', 'Atividades', 'Medalhas'] as const;
type Tab = (typeof TABS)[number];

/** O perfil de outra pessoa: o que é público e, em conta privada, só para quem ela aceitou. */
export default function Person() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const uid = user?.uid;
  const sample = useDemo();
  const example = useDemoFeed();
  const now = useClock('minute');
  const { close } = useClose('/');
  const [tab, setTab] = useState<Tab>('Posts');
  const [spot, setSpot] = useState<Spot | null>(null);
  const person = usePerson(id);
  const follows = useFollows(uid);
  const blocked = useBlocks(sample ? undefined : uid);
  const profile = person.status === 'ready' ? person.value : undefined;
  const accepted = follows?.get(id) === 'accepted';
  const locked = profile?.privateAccount === true && !accepted;
  const ready = person.status !== 'loading' && follows !== null && (sample || blocked.ready);
  const gone = person.status === 'ready' && (!person.value || blocked.hidden.has(id));

  const asked = sample || !ready || gone ? undefined : id;
  const posts = usePostCount(locked ? undefined : asked, accepted);
  const followers = useFollowerCount(asked);
  const following = useFollowerCount(asked, 'followerId');
  const count = sample ? example.posts.filter((p) => p.authorId === id).length : posts;

  if (id === (sample ? 'eu' : uid)) return <Redirect href="/perfil" />;
  const name = profile?.name || 'Alguém';
  const view = { id, uid, now, name, reach: accepted ? 'accepted' : 'open' } as const;
  return (
    <PersonHere.Provider value={id}>
      <View style={styles.screen}>
        <ScreenHeader
          title={profile && !gone && profile.username ? `@${profile.username}` : ''}
          fallback="/"
          right={
            profile && !gone ? (
              <Pressable style={styles.more} onPress={(e) => setSpot({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} accessibilityRole="button" accessibilityLabel={`Opções de ${name}`}>
                <MaterialCommunityIcons name="dots-horizontal" size={24} color={colors.text} />
              </Pressable>
            ) : (
              <View style={styles.more} />
            )
          }
        />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          {!ready ? (
            <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando o perfil" />
          ) : person.status === 'error' ? (
            <Note title="Não deu para carregar o perfil" text="Confira a internet." />
          ) : gone || !profile ? (
            <Note title="Este perfil não está disponível" />
          ) : (
            <>
              <ProfileHeader
                other={{ id, uid, locked, followers: sample ? profile.followers : followers, following: sample ? profile.following : following }}
                name={name}
                profile={profile}
                first={{ value: count, label: count === 1 ? 'post' : 'posts', open: () => setTab('Posts') }}
              />
              {locked ? (
                <Camouflage
                  mode="hidden"
                  title={`${name} está em camuflagem`}
                  text={follows?.get(id) === 'pending' ? `Pedido enviado. As cores aparecem quando ${name} aceitar.` : `Perfil privado: só quem ${name} aceita vê os posts e os treinos.`}
                />
              ) : (
                <>
                  <View style={styles.tabs}>
                    <SlidingTabs tabs={TABS} active={tab} onChange={setTab} />
                  </View>
                  {tab === 'Medalhas' ? <Note title="Medalhas em breve" /> : <PersonPosts key={tab} {...view} workouts={tab === 'Atividades'} />}
                </>
              )}
            </>
          )}
        </ScrollView>
        {spot && <PersonMenu spot={spot} id={id} name={name} uid={uid} onBlocked={close} onLeave={() => {}} onClosed={() => setSpot(null)} />}
      </View>
    </PersonHere.Provider>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  loading: { marginTop: 120 },
  tabs: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
}));
