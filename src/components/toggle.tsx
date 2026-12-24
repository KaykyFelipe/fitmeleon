import type { ComponentProps } from 'react';
import { Platform, Switch } from 'react-native';

import { useTheme } from '@/theme';

/** Chave liga e desliga. No navegador, a bolinha ligada tem uma cor própria, que os tipos do React Native não conhecem. */
const WEB = Platform.OS === 'web' ? ({ activeThumbColor: '#ffffff' } as object) : null;

type Props = Pick<ComponentProps<typeof Switch>, 'value' | 'onValueChange' | 'accessibilityLabel'> & { color?: string };

export function Toggle({ color: given, ...props }: Props) {
  const { colors, dark } = useTheme();
  const color = given ?? colors.action;
  return <Switch {...props} {...WEB} trackColor={{ false: dark ? colors.cardBorder : colors.thread, true: color }} thumbColor="#ffffff" />;
}
