import { router, useScrollToTop } from 'expo-router';
import { useImperativeHandle, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DarkMural } from '@/components/feed/dark-mural';
import { trackHomeScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { HomeHeader, useHomeHeaderHeight, type HomeTab } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';

const EMPTY: Record<HomeTab, { title: string; text: string }> = {
  'Para você': { title: 'Este mural está apagado', text: 'Treinou, correu ou comeu bem?\nO primeiro post acende a luz.' },
  Seguindo: { title: 'Ninguém aceso por aqui', text: 'Quando der para seguir pessoas, os posts delas acendem este mural.' },
  Explorar: { title: 'Ainda no escuro', text: 'Aqui vão ficar a busca de pessoas, os posts em alta e quem combina com você.' },
};

export default function HomeScreen() {
  const [tab, setTab] = useState<HomeTab>('Para você');
  const top = useHomeHeaderHeight();
  const bottom = useTabBarSpace();
  const reduce = useReduceMotion();
  const compact = useHomeCompact();
  const feed = useRef<ComponentRef<typeof ScrollView>>(null);
  const toTop = useRef<{ scrollToTop: () => void }>(null);
  // Tocar em Início com o Início aberto volta ao topo, onde a navegação aparece inteira.
  useImperativeHandle(toTop, () => ({ scrollToTop: () => feed.current?.scrollTo({ y: 0, animated: !reduce }) }), [reduce]);
  useScrollToTop(toTop);

  return (
    <View style={styles.screen}>
      <HomeHeader active={tab} onChange={setTab} hidden={compact} />
      <ScrollView
        ref={feed}
        contentContainerStyle={[styles.content, { paddingTop: top + 36, paddingBottom: bottom }]}
        scrollIndicatorInsets={{ top }}
        onScroll={trackHomeScroll}
        scrollEventThrottle={16}>
        <DarkMural key={tab} {...EMPTY[tab]} onLight={tab === 'Para você' ? () => router.push('/novo-post') : undefined} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, flexGrow: 1 },
});
