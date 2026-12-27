import { router, useIsFocused, useScrollToTop } from 'expo-router';
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Text, View, type FlatList } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, useAnimatedRef } from 'react-native-reanimated';

import { DarkMural } from '@/components/feed/dark-mural';
import { PostCard } from '@/components/feed/post-card';
import { PullFace } from '@/components/feed/pull-face';
import { Sweep } from '@/components/feed/sweep';
import { usePull } from '@/components/feed/use-pull';
import { useLogoOnScreen } from '@/components/hidden-logo';
import { trackHomeScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { HomeHeader, useHomeHeaderHeight, type HomeTab } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { notify } from '@/components/toast';
import { useFeed } from '@/feed/data';
import { setJustPosted, useJustPosted } from '@/feed/just-posted';
import type { Post } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { SLOT } from '@/lib/pull';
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
  const [feed, refresh] = useFeed(user?.uid);
  const [visit, setVisit] = useState(0);
  const now = useNow(60_000);
  const fresh = useJustPosted();
  const list = useAnimatedRef<FlatList<Post>>();
  const toTop = useRef<{ scrollToTop: () => void }>(null);
  const pull = usePull({
    list,
    refresh,
    onScroll: trackHomeScroll,
    onDone: (ok) => {
      // O mural vazio tenta acender de novo.
      setVisit((n) => n + 1);
      if (ok) AccessibilityInfo.announceForAccessibility('Página atualizada');
      else notify('Não deu para atualizar. Confira a internet.', { bad: true });
    },
  });
  // Tocar em Início com o Início aberto volta ao topo, onde a navegação aparece inteira. Já no topo, busca posts novos.
  useImperativeHandle(toTop, () => ({ scrollToTop: () => void (pull.run() || list.current?.scrollToOffset({ offset: 0, animated: !reduce })) }), [list, pull, reduce]);
  useScrollToTop(toTop);

  const forYou = tab === 'Para você';
  const posts = forYou && feed.status === 'ready' ? feed.value : NONE;
  const lit = fresh ? posts.find((p) => p.id === fresh) : undefined;
  const calm = useCallback(() => setJustPosted(null), []);

  useEffect(() => {
    if (!fresh) return;
    list.current?.scrollToOffset({ offset: 0, animated: false });
    if (reduce) calm();
  }, [calm, fresh, list, reduce]);

  const posted = (
    <Animated.FlatList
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
            <DarkMural key={`${tab}${visit}`} {...EMPTY[tab]} onLight={forYou ? () => router.push('/novo-post') : undefined} />
          </View>
        )
      }
      style={styles.list}
      contentContainerStyle={{ paddingTop: top + SLOT, paddingBottom: bottom }}
      scrollIndicatorInsets={{ top: top + SLOT }}
      animatedProps={pull.lock}
      alwaysBounceVertical
      overScrollMode="never"
      onScroll={pull.scroll}
      scrollEventThrottle={16}
      initialNumToRender={5}
      windowSize={7}
    />
  );

  return (
    <View style={styles.screen}>
      <HomeHeader active={tab} onChange={setTab} hidden={compact} />
      <PullFace {...pull.face} top={top} />
      <Animated.View style={[styles.fill, pull.style]}>{pull.gesture ? <GestureDetector gesture={pull.gesture} touchAction="pan-y">{posted}</GestureDetector> : posted}</Animated.View>
      {lit && !reduce && <Sweep color={modalities[lit.type].color} onEnd={calm} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  fill: { flex: 1 },
  /** Começa acima da tela: com o vão aberto, ela desce e não deixa um buraco em cima. */
  list: { flex: 1, marginTop: -SLOT },
  empty: { paddingTop: 30, paddingHorizontal: 16 },
  loading: { marginTop: 80 },
  message: { marginTop: 60, marginHorizontal: 32, fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
}));
