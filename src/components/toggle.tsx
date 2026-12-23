import type { ComponentProps } from 'react';
import { Platform, Switch } from 'react-native';

import { colors } from '@/theme';

/** Chave liga e desliga. No navegador, a bolinha ligada tem uma cor própria, que os tipos do React Native não conhecem. */
const WEB = Platform.OS === 'web' ? ({ activeThumbColor: '#ffffff' } as object) : null;

type Props = Pick<ComponentProps<typeof Switch>, 'value' | 'onValueChange' | 'accessibilityLabel'> & { color?: string };

export function Toggle({ color = colors.action, ...props }: Props) {
  return <Switch {...props} {...WEB} trackColor={{ false: colors.cardBorder, true: color }} thumbColor="#ffffff" />;
}
