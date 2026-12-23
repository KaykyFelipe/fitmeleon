import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useScrollToTop } from 'expo-router';
import { useImperativeHandle, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { trackHomeScroll, useHomeCompact } from '@/components/hide-on-scroll';
import { HomeHeader, useHomeHeaderHeight, type HomeTab } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts } from '@/theme';

const EMPTY_TEXT: Record<HomeTab, string> = {
  'Para você': 'Os posts públicos da comunidade aparecem aqui. O feed chega na etapa 3.',
  Seguindo: 'Os posts de quem você segue aparecem aqui, do mais novo ao mais antigo.',
  Explorar: 'Busca de pessoas, posts em alta e sugestões de quem seguir.',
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
        contentContainerStyle={[styles.content, { paddingTop: top + 16, paddingBottom: bottom }]}
        scrollIndicatorInsets={{ top }}
        onScroll={trackHomeScroll}
        scrollEventThrottle={16}>
        <View style={styles.empty}>
          <MaterialCommunityIcons name="leaf" size={32} color={colors.logoGreen} />
          <Text style={styles.emptyTitle}>Nada por aqui ainda</Text>
          <Text style={styles.emptyText}>{EMPTY_TEXT[tab]}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, flexGrow: 1 },
  empty: {
    marginTop: 48,
    alignItems: 'center',
    gap: 8,
    padding: 24,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emptyTitle: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  emptyText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },
});
