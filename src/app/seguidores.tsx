import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FollowButton } from '@/components/feed/follow-button';
import { PersonRow } from '@/components/feed/person-row';
import { usePages } from '@/components/feed/use-pages';
import { ScreenHeader } from '@/components/profile/screen-header';
import { SlidingTabs } from '@/components/sliding-tabs';
import { useFollowers, useFollows } from '@/feed/follows';
import { useAuth } from '@/lib/auth';
import { useBio, useName } from '@/profile/faces';
import { fonts, themed, useTheme } from '@/theme';

const TABS = ['Seguidores', 'Seguindo'] as const;
type Tab = (typeof TABS)[number];

function Person({ id, uid, back }: { id: string; uid: string | undefined; back: boolean }) {
  const name = useName(id) || 'Alguém';
  const bio = useBio(id);
  return (
    <PersonRow id={id} name={name} text={bio.replace(/\s+/g, ' ')}>
      <FollowButton id={id} name={name} uid={uid} back={back} />
    </PersonRow>
  );
}

/** Quem a pessoa segue. Quem ela deixa de seguir continua na lista até a tela fechar, para dar tempo de voltar atrás. */
function useFollowing(uid: string | undefined): string[] | null {
  const follows = useFollows(uid);
  const [seen, setSeen] = useState<string[]>([]);
  const fresh = follows ? [...follows.keys()].filter((id) => !seen.includes(id)) : [];
  if (fresh.length > 0) setSeen([...seen, ...fresh]);
  return follows ? seen : null;
}

/** Quem segue a pessoa e quem ela segue, lado a lado. `aba` diz em qual abrir. */
export default function Followers() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid;
  const { aba } = useLocalSearchParams<{ aba?: string }>();
  const [tab, setTab] = useState<Tab>(aba === 'Seguindo' ? 'Seguindo' : 'Seguidores');
  const pages = usePages(TABS.length, (index) => setTab(TABS[index]));
  const { go } = pages;
  const [first] = useState(TABS.indexOf(tab));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => go(first, true), []);

  const followers = useFollowers(uid);
  const following = useFollowing(uid);
  const lists: Record<Tab, { ids: string[] | null; empty: string }> = {
    Seguidores: {
      ids: followers.status === 'ready' ? followers.value.filter((f) => f.status === 'accepted').map((f) => f.id) : null,
      empty: 'Ninguém segue você ainda.',
    },
    Seguindo: { ids: following, empty: 'Você ainda não segue ninguém.' },
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tab} />
      <View style={styles.tabs}>
        <SlidingTabs
          tabs={TABS}
          active={tab}
          position={pages.position}
          onChange={(next) => {
            go(TABS.indexOf(next));
            setTab(next);
          }}
        />
      </View>
      <GestureDetector gesture={pages.gesture} touchAction="pan-y">
        <Animated.View style={[styles.pages, { width: pages.width * TABS.length }, pages.slide]}>
          {TABS.map((page) => {
            const { ids, empty } = lists[page];
            const failed = page === 'Seguidores' && followers.status === 'error';
            const active = page === tab;
            return (
              <View key={page} style={{ width: pages.width }} aria-hidden={!active} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
                <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
                  {failed ? (
                    <Text style={styles.text}>Não deu para carregar. Confira a internet.</Text>
                  ) : !ids ? (
                    <ActivityIndicator color={colors.action} style={styles.loading} />
                  ) : ids.length === 0 ? (
                    <Text style={styles.text}>{empty}</Text>
                  ) : (
                    ids.map((id) => <Person key={id} id={id} uid={uid} back={page === 'Seguidores'} />)
                  )}
                </ScrollView>
              </View>
            );
          })}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: colors.background },
  tabs: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  pages: { flex: 1, flexDirection: 'row' },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 6 },
  loading: { marginTop: 60 },
  text: { marginTop: 60, fontFamily: fonts.body, fontSize: 15.5, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
}));
