import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

type Props = { size: number; color?: string };

function Line({ d, size, color }: Props & { d: string }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill="none" stroke={color ?? colors.icon} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Balão de comentário. */
export const Bubble = (props: Props) => <Line {...props} d="M9.6 3.9 H14.4 A7.1 7.1 0 0 1 17.9 17.2 L10.6 21.2 V18.1 H9.6 A7.1 7.1 0 0 1 9.6 3.9 Z" />;
/** Compartilhar. */
export const ShareUp = (props: Props) => (
  <Line {...props} d="M12 15.5 V3.8 M7.2 8.4 L12 3.6 L16.8 8.4 M4 14.5 V18.6 A1.9 1.9 0 0 0 5.9 20.5 H18.1 A1.9 1.9 0 0 0 20 18.6 V14.5" />
);
