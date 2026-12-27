import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { trackScroll } from '@/components/hide-on-scroll';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { fonts, themed, useTheme } from '@/theme';

type Props = { title: string; description: string; accent?: string };

/** Tela provisória das abas que ainda serão construídas nas próximas etapas. */
export function PlaceholderScreen({ title, description, accent: given }: Props) {
  const { colors } = useTheme();
  const accent = given ?? colors.action;
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();

  return (
    <ScrollView
      style={styles.screen}
      onScroll={trackScroll}
      scrollEventThrottle={32}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: bottom }]}>
      <Text style={styles.title}>{title}</Text>
      <View style={[styles.card, { borderColor: accent }]}>
        <Text style={styles.badge}>Em construção</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <ClearEdge />
    </ScrollView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 16 },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  badge: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.textSecondary, textTransform: 'uppercase' },
  description: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.text },
}));
