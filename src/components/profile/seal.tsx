import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useVip } from '@/profile/faces';
import { useTheme } from '@/theme';

/** Doze ondas em volta do círculo. */
const EDGE = (() => {
  const at = (i: number, r: number) => {
    const a = (i * Math.PI) / 12 - Math.PI / 2;
    return `${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`;
  };
  return `M${at(-1, 9.6)} ${Array.from({ length: 12 }, (_, i) => `Q${at(i * 2, 12.9)} ${at(i * 2 + 1, 9.6)}`).join(' ')} Z`;
})();

/** O selo azul de quem é VIP. */
export function Seal({ size = 17 }: { size?: number }) {
  const { modalities } = useTheme();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="VIP">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={EDGE} fill={modalities.run.color} />
        <Path d="M7.7 12.4 L10.7 15.3 L16.4 9.2" stroke="#ffffff" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

/** O mesmo selo, ao lado do nome de qualquer pessoa. Vem do perfil dela: aparece e some em todos os posts de uma vez. */
export function VipSeal({ id, size }: { id: string | undefined; size?: number }) {
  return useVip(id) ? <Seal size={size} /> : null;
}
