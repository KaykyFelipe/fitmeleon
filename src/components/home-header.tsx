import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SlidingTabs } from '@/components/sliding-tabs';
import { colors, MIN_TOUCH } from '@/theme';

export const HOME_TABS = ['Para você', 'Seguindo', 'Explorar'] as const;
export type HomeTab = (typeof HOME_TABS)[number];

type Props = { active: HomeTab; onChange: (tab: HomeTab) => void; hasNotifications?: boolean };

/**
 * Topo fixo do Início: logo, notificações com ponto verde e as abas Para você, Seguindo e Explorar.
 * O ícone de mensagens fica oculto até existir mensagem direta
 * (Proposta da especificação).
 */
export function HomeHeader({ active, onChange, hasNotifications = false }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topRow}>
        <Image
          source={require('@/assets/brand/fitmeleon-logotipo-branco.png')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Fitmeleon"
        />
        <Pressable style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Notificações">
          <MaterialCommunityIcons name="bell-outline" size={24} color={colors.text} />
          {hasNotifications && <View style={styles.dot} />}
        </Pressable>
      </View>

      <SlidingTabs tabs={HOME_TABS} active={active} onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 132, height: 18 },
  iconButton: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.action,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
});
