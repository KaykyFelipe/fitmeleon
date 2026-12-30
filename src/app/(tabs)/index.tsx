import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { DarkMural } from '@/components/feed/dark-mural';
import { FeedPage } from '@/components/feed/feed-page';
import { Sweep } from '@/components/feed/sweep';
import { PagesSwipe } from '@/components/feed/swipe';
import { usePages } from '@/components/feed/use-pages';
import { WhoToFollow } from '@/components/feed/who-to-follow';
import { useLogoOnScreen } from '@/components/hidden-logo';
import { resetScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { HOME_TABS, HomeHeader, type HomeTab } from '@/components/home-header';
import { useFeed } from '@/feed/data';
import { setJustPosted, useJustPosted } from '@/feed/just-posted';
import { useFollowers, useFollows } from '@/feed/follows';
import { postTone, type Post } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { useNewPost } from '@/feed/new-post';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { useMe } from '@/profile/me';
import { fonts, themed, useTheme } from '@/theme';

const EMPTY: Record<HomeTab, { title: string; text: string }> = {
  'Para você': { title: 'Este mural está apagado', text: 'Treinou, correu ou comeu bem?\nO primeiro post acende a luz.' },
  Seguindo: { title: 'Ninguém aceso por aqui', text: 'Os posts de quem você segue acendem este mural.' },
  Explorar: { title: 'Ainda no escuro', text: 'Aqui vão ficar a busca de pessoas, os posts em alta e quem combina com você.' },
};
const NONE: Post[] = [];

/** Início: Para você, Seguindo e Explorar lado a lado. Deslizar para os lados ou tocar no nome troca de página. */
export default function HomeScreen() {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const [tab, setTab] = useState<HomeTab>('Para você');
  const reduce = useReduceMotion();
  const compact = useHomeCompact();
  useLogoOnScreen(useIsFocused() && !compact);
  const { user } = useAuth();
  const me = useMe(user?.uid);
  const [feed, refresh] = useFeed(user?.uid);
  const now = useNow(60_000);
  const fresh = useJustPosted();
  const { start, question } = useNewPost();

  const pages = usePages(HOME_TABS.length, (index) => setTab(HOME_TABS[index]), { menu: true });
  // Cada página guarda onde parou: a nova chega com o cabeçalho e a barra inteiros.
  useEffect(resetScroll, [tab]);

  const posts = feed.status === 'ready' ? feed.value : NONE;
  const follows = useFollows(user?.uid);
  const followed = useMemo(() => (follows ? posts.filter((p) => follows.get(p.authorId) === 'accepted') : NONE), [follows, posts]);
  const followers = useFollowers(user?.uid);
  const asked = followers.status === 'ready' && followers.value.some((f) => f.status === 'pending');
  const lit = fresh ? posts.find((p) => p.id === fresh) : undefined;
  const calm = useCallback(() => setJustPosted(null), []);
  // Um post novo aparece no Para você, esteja a pessoa em que página estiver.
  const [seen, setSeen] = useState(fresh);
  if (seen !== fresh) {
    setSeen(fresh);
    if (fresh) setTab('Para você');
  }
  const show = useEffectEvent(() => {
    pages.go(0, true);
    if (reduce) calm();
  });
  useEffect(() => {
    if (fresh) show();
  }, [fresh]);

  const empty = (page: HomeTab, visit: number) => {
    const forYou = page === 'Para você';
    const live = page !== 'Explorar';
    if (live && feed.status === 'loading') return <ActivityIndicator color={colors.action} style={styles.loading} />;
    if (live && feed.status === 'error') return <Text style={styles.message}>Não deu para carregar os posts. Confira a internet.</Text>;
    return (
      <View style={styles.empty}>
        <DarkMural key={visit} {...EMPTY[page]} awake={page === tab} onLight={forYou ? start : undefined} />
        {page === 'Seguindo' && <WhoToFollow posts={posts} uid={user?.uid} />}
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <HomeHeader
        me={me}
        active={tab}
        onChange={(next) => {
          pages.go(HOME_TABS.indexOf(next));
          setTab(next);
        }}
        position={pages.position}
        hidden={compact}
        hasNotifications={asked}
      />
      <PagesSwipe value={pages.gesture}>
      <GestureDetector gesture={pages.gesture} touchAction="pan-y">
        <Animated.View style={[styles.pages, { width: pages.width * HOME_TABS.length }, pages.slide]}>
          {HOME_TABS.map((page) => (
            <View key={page} style={{ width: pages.width }}>
              <FeedPage
                active={page === tab}
                posts={page === 'Para você' ? posts : page === 'Seguindo' ? followed : NONE}
                uid={user?.uid}
                now={now}
                fresh={page === 'Para você' ? fresh : null}
                refresh={refresh}
                between={page === 'Para você' ? <WhoToFollow posts={posts} uid={user?.uid} /> : undefined}
                empty={(visit) => empty(page, visit)}
              />
            </View>
          ))}
        </Animated.View>
      </GestureDetector>
      </PagesSwipe>
      {question}
      {lit && !reduce && <Sweep color={postTone(lit.type, lit.attachment, theme)} onEnd={calm} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, overflow: 'hidden', backgroundColor: colors.background },
  pages: { flex: 1, flexDirection: 'row' },
  empty: { paddingTop: 30, paddingHorizontal: 16 },
  loading: { marginTop: 80 },
  message: { marginTop: 60, marginHorizontal: 32, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
}));
