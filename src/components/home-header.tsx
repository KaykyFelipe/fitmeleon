import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { SlidingTabs } from '@/components/sliding-tabs';
import { useCollapse } from '@/lib/use-collapse';
import { MIN_TOUCH, themed, useTheme } from '@/theme';

export const HOME_TABS = ['Para você', 'Seguindo', 'Explorar'] as const;
export type HomeTab = (typeof HOME_TABS)[number];

/** Em neon no escuro. No claro, o brilho lavaria as cores: o mesmo desenho vem cheio. */
const NEON = require('@/assets/brand/fitmeleon-logotipo-neon.png');
const INK = require('@/assets/brand/fitmeleon-logotipo-neon-claro.png');
const TOP_GAP = 4;
const LINE = StyleSheet.hairlineWidth;

/** Altura do cabeçalho aberto. O feed começa embaixo dele e não muda de lugar quando ele se recolhe. */
export const useHomeHeaderHeight = (): number => useSafeAreaInsets().top + TOP_GAP + MIN_TOUCH * 2 + LINE;

type Props = { active: HomeTab; onChange: (tab: HomeTab) => void; /** Onde as páginas estão, para a barrinha andar junto. */ position: SharedValue<number>; hidden: boolean; hasNotifications?: boolean };

/**
 * Topo do Início, por cima do feed: logo nas cores do neon no centro, notificações com ponto verde à direita e as abas
 * Para você, Seguindo e Explorar. Recolhido, sobe inteiro e fica só uma faixa lisa atrás do relógio do celular.
 * O ícone de mensagens fica oculto até existir mensagem direta (Proposta da especificação).
 */
export function HomeHeader({ active, onChange, position, hidden, hasNotifications = false }: Props) {
  const { colors, dark } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const height = useHomeHeaderHeight();
  const collapse = useCollapse(hidden);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -collapse.get() * height }] }), [height]);

  return (
    <View style={styles.layer}>
      <Animated.View style={[styles.header, { height, paddingTop: insets.top + TOP_GAP, pointerEvents: hidden ? 'none' : 'auto' }, slide]} aria-hidden={hidden}>
        <View style={styles.topRow}>
          <Image source={dark ? NEON : INK} style={styles.logo} contentFit="contain" accessibilityLabel="Fitmeleon" />
          <Pressable style={styles.bell} disabled={hidden} tabIndex={hidden ? -1 : 0} accessibilityRole="button" accessibilityLabel="Notificações">
            <MaterialCommunityIcons name="bell-outline" size={24} color={colors.text} />
            {hasNotifications && <View style={styles.dot} />}
          </Pressable>
        </View>
        <SlidingTabs tabs={HOME_TABS} active={active} onChange={onChange} position={position} hidden={hidden} titled />
      </Animated.View>
      <View style={[styles.statusBar, { height: insets.top }]} />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  /** Vem antes do feed para o leitor de tela, e o `zIndex` põe por cima dele. */
  layer: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1, pointerEvents: 'box-none' },
  header: { backgroundColor: colors.background, paddingHorizontal: 16, borderBottomWidth: LINE, borderBottomColor: colors.divider },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background, pointerEvents: 'none' },
  topRow: { height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  /** A imagem tem uma folga em volta das letras, para o brilho. */
  logo: { width: 148, height: 24 },
  bell: { position: 'absolute', right: -8, width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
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
}));
