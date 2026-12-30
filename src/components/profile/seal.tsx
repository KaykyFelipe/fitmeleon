import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { BADGE_NAME, type Badge } from '@/profile/badge';
import { useBadge } from '@/profile/faces';
import { useTheme } from '@/theme';

/** Doze ondas em volta do círculo. */
const EDGE = (() => {
  const at = (i: number, r: number) => {
    const a = (i * Math.PI) / 12 - Math.PI / 2;
    return `${(12 + Math.cos(a) * r).toFixed(2)} ${(12 + Math.sin(a) * r).toFixed(2)}`;
  };
  return `M${at(-1, 9.6)} ${Array.from({ length: 12 }, (_, i) => `Q${at(i * 2, 12.9)} ${at(i * 2 + 1, 9.6)}`).join(' ')} Z`;
})();

/** Do amarelo claro ao laranja, na diagonal, como metal. */
const GOLD = ['#ffd766', '#f7a21b', '#d9730a'] as const;

/** Dourado para os donos do app, azul para quem tem um plano. */
export function Seal({ badge, size = 17 }: { badge: Badge; size?: number }) {
  const { modalities } = useTheme();
  const gold = badge === 'owner';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={BADGE_NAME[badge]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {gold && (
          <Defs>
            <LinearGradient id="dourado" x1="0" y1="0" x2="1" y2="1">
              {GOLD.map((c, i) => (
                <Stop key={c} offset={i / 2} stopColor={c} />
              ))}
            </LinearGradient>
          </Defs>
        )}
        <Path d={EDGE} fill={gold ? 'url(#dourado)' : modalities.run.color} />
        <Path d="M7.7 12.4 L10.7 15.3 L16.4 9.2" stroke={gold ? '#3a1c00' : '#ffffff'} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

/** O mesmo selo, ao lado do nome de qualquer pessoa. Vem do perfil dela: aparece e some em todos os posts de uma vez. */
export function VipSeal({ id, size }: { id: string | undefined; size?: number }) {
  const badge = useBadge(id);
  return badge && <Seal badge={badge} size={size} />;
}
