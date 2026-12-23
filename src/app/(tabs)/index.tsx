import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { trackScroll } from '@/components/hide-on-scroll';
import { HomeHeader, type HomeTab } from '@/components/home-header';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { colors, fonts } from '@/theme';

const EMPTY_TEXT: Record<HomeTab, string> = {
  'Para você': 'Os posts públicos da comunidade aparecem aqui. O feed chega na etapa 3.',
  Seguindo: 'Os posts de quem você segue aparecem aqui, do mais novo ao mais antigo.',
  Explorar: 'Busca de pessoas, posts em alta e sugestões de quem seguir.',
};

export default function HomeScreen() {
  const [tab, setTab] = useState<HomeTab>('Para você');
  const bottom = useTabBarSpace();

  return (
    <View style={styles.screen}>
      <HomeHeader active={tab} onChange={setTab} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]} onScroll={trackScroll} scrollEventThrottle={32}>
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
