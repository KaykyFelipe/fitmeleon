import { useScrollToTop } from 'expo-router';
import { useEffect, useImperativeHandle, useRef, useState, type ReactElement } from 'react';
import { AccessibilityInfo, View, type FlatList } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInDown, useAnimatedRef } from 'react-native-reanimated';

import { ClearEdge } from '@/components/apple-bar';
import { PostCard } from '@/components/feed/post-card';
import { PullFace } from '@/components/feed/pull-face';
import { usePull } from '@/components/feed/use-pull';
import { onHomeTop, trackHomeScroll } from '@/components/hide-on-scroll';
import { useHomeHeaderHeight } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { notify } from '@/components/toast';
import type { Post } from '@/feed/post';
import { useReduceMotion } from '@/lib/motion';
import { SLOT } from '@/lib/pull';
import { themed, TIME } from '@/theme';

type Props = {
  /** É a página que a pessoa está vendo. */
  active: boolean;
  posts: Post[];
  uid?: string;
  now: number;
  /** O post que acabou de ser publicado. */
  fresh: string | null;
  refresh: () => Promise<boolean>;
  /** Entra no meio da lista, depois do terceiro post. */
  between?: ReactElement;
  /** O que aparece sem posts. `visit` muda a cada vez que a página é atualizada. */
  empty: (visit: number) => ReactElement;
};

const BETWEEN = 2;

/** Uma das páginas do Início: a lista de posts, com o puxar para atualizar só dela. */
export function FeedPage({ active, posts, uid, now, fresh, refresh, between, empty }: Props) {
  const styles = useStyles();
  const top = useHomeHeaderHeight();
  const bottom = useTabBarSpace();
  const reduce = useReduceMotion();
  const [visit, setVisit] = useState(0);
  const list = useAnimatedRef<FlatList<Post>>();
  const toTop = useRef<{ scrollToTop: () => void }>(null);
  const pull = usePull({
    list,
    refresh,
    // A página que ficou para trás ainda pode estar rolando no embalo.
    onScroll: (y, max) => active && trackHomeScroll(y, max),
    onDone: (ok) => {
      // O mural vazio tenta acender de novo.
      setVisit((n) => n + 1);
      if (ok) AccessibilityInfo.announceForAccessibility('Página atualizada');
      else notify('Não deu para atualizar. Confira a internet.', { bad: true });
    },
  });
  // Tocar em Início com o Início aberto volta ao topo, onde a navegação aparece inteira. Já no topo, busca posts novos.
  useImperativeHandle(
    toTop,
    () => ({ scrollToTop: () => void (active && (pull.run() || list.current?.scrollToOffset({ offset: 0, animated: !reduce }))) }),
    [active, list, pull, reduce],
  );
  useScrollToTop(toTop);
  // No iPhone com iOS 26, a casa sozinha não é a barra da Apple, e o toque nela chega por aqui.
  useEffect(() => onHomeTop(() => toTop.current?.scrollToTop()), []);

  useEffect(() => {
    if (fresh) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [fresh, list]);

  const posted = (
    <Animated.FlatList
      ref={list}
      data={posts}
      keyExtractor={(p) => p.id}
      renderItem={({ item, index }) => (
        <Animated.View entering={item.id === fresh && !reduce ? FadeInDown.duration(TIME.swap).delay(200) : undefined}>
          <PostCard post={item} uid={uid} now={new Date(Math.max(now, item.at.getTime()))} />
          {index === Math.min(BETWEEN, posts.length - 1) && between}
        </Animated.View>
      )}
      ListHeaderComponent={ClearEdge}
      ListEmptyComponent={empty(visit)}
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

  // A lista vem primeiro: é assim que a barra do iPhone encontra a rolagem que a faz encolher.
  return (
    <View style={styles.fill} aria-hidden={!active}>
      <Animated.View style={[styles.fill, pull.style]}>{pull.gesture ? <GestureDetector gesture={pull.gesture} touchAction="pan-y">{posted}</GestureDetector> : posted}</Animated.View>
      <PullFace {...pull.face} top={top} />
    </View>
  );
}

const useStyles = themed(() => ({
  fill: { flex: 1 },
  /** Começa acima da tela: com o vão aberto, ela desce e não deixa um buraco em cima. */
  list: { flex: 1, marginTop: -SLOT },
}));
