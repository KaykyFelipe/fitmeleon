import type { ComponentProps } from 'react';
import { Platform, Switch } from 'react-native';

import { colors } from '@/theme';

/** Chave liga e desliga. No navegador, a bolinha ligada tem uma cor própria, que os tipos do React Native não conhecem. */
const WEB = Platform.OS === 'web' ? ({ activeThumbColor: '#ffffff' } as object) : null;

export function Toggle(props: Pick<ComponentProps<typeof Switch>, 'value' | 'onValueChange' | 'accessibilityLabel'>) {
  return <Switch {...props} {...WEB} trackColor={{ false: colors.cardBorder, true: colors.action }} thumbColor="#ffffff" />;
}
