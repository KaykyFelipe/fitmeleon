import { router, useIsFocused, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DarkMural } from '@/components/feed/dark-mural';
import { PostCard } from '@/components/feed/post-card';
import { Sweep } from '@/components/feed/sweep';
import { useLogoOnScreen } from '@/components/hidden-logo';
import { trackHomeScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { HomeHeader, useHomeHeaderHeight, type HomeTab } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useFeed } from '@/feed/data';
import { setJustPosted, useJustPosted } from '@/feed/just-posted';
import type { Post } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { fonts, themed, TIME, useTheme } from '@/theme';

const EMPTY: Record<HomeTab, { title: string; text: string }> = {
  'Para você': { title: 'Este mural está apagado', text: 'Treinou, correu ou comeu bem?\nO primeiro post acende a luz.' },
  Seguindo: { title: 'Ninguém aceso por aqui', text: 'Quando der para seguir pessoas, os posts delas acendem este mural.' },
  Explorar: { title: 'Ainda no escuro', text: 'Aqui vão ficar a busca de pessoas, os posts em alta e quem combina com você.' },
};
const NONE: Post[] = [];

export default function HomeScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const [tab, setTab] = useState<HomeTab>('Para você');
  const top = useHomeHeaderHeight();
  const bottom = useTabBarSpace();
  const reduce = useReduceMotion();
  const compact = useHomeCompact();
  useLogoOnScreen(useIsFocused() && !compact);
  const { user } = useAuth();
  const feed = useFeed(user?.uid);
  const now = useNow(60_000);
  const fresh = useJustPosted();
  const list = useRef<FlatList<Post>>(null);
  const toTop = useRef<{ scrollToTop: () => void }>(null);
  // Tocar em Início com o Início aberto volta ao topo, onde a navegação aparece inteira.
  useImperativeHandle(toTop, () => ({ scrollToTop: () => list.current?.scrollToOffset({ offset: 0, animated: !reduce }) }), [reduce]);
  useScrollToTop(toTop);

  const forYou = tab === 'Para você';
  const posts = forYou && feed.status === 'ready' ? feed.value : NONE;
  const lit = fresh ? posts.find((p) => p.id === fresh) : undefined;
  const calm = useCallback(() => setJustPosted(null), []);

  useEffect(() => {
    if (!fresh) return;
    list.current?.scrollToOffset({ offset: 0, animated: false });
    if (reduce) calm();
  }, [calm, fresh, reduce]);

  return (
    <View style={styles.screen}>
      <HomeHeader active={tab} onChange={setTab} hidden={compact} />
      <FlatList
        ref={list}
        data={posts}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <Animated.View entering={item.id === fresh && !reduce ? FadeInDown.duration(TIME.swap).delay(200) : undefined}>
            <PostCard post={item} uid={user?.uid} now={new Date(Math.max(now, item.at.getTime()))} />
          </Animated.View>
        )}
        ListEmptyComponent={
          forYou && feed.status === 'loading' ? (
            <ActivityIndicator color={colors.action} style={styles.loading} />
          ) : forYou && feed.status === 'error' ? (
            <Text style={styles.message}>Não deu para carregar os posts. Confira a internet.</Text>
          ) : (
            <View style={styles.empty}>
              <DarkMural key={tab} {...EMPTY[tab]} onLight={forYou ? () => router.push('/novo-post') : undefined} />
            </View>
          )
        }
        contentContainerStyle={{ paddingTop: top, paddingBottom: bottom }}
        scrollIndicatorInsets={{ top }}
        onScroll={trackHomeScroll}
        scrollEventThrottle={16}
        initialNumToRender={5}
        windowSize={7}
      />
      {lit && !reduce && <Sweep color={modalities[lit.type].color} onEnd={calm} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { paddingTop: 30, paddingHorizontal: 16 },
  loading: { marginTop: 80 },
  message: { marginTop: 60, marginHorizontal: 32, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
}));
