import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import type { PaidPlan } from '@/profile/plan-gives';
import { useTheme } from '@/theme';

const NEON = require('@/assets/brand/fitmeleon-logotipo-neon.png');
const INK = require('@/assets/brand/fitmeleon-logotipo-neon-claro.png');
/** Na imagem da logo, a letra ocupa esta parte da altura; o resto é a folga do brilho. */
const CAP = 0.68;
const RATIO = 6.18;

/** Letras desenhadas como as da logo: barras grossas, cantos em folha e um respiro no lugar das emendas. Altura 100. */
const STEM = 19;
const LETTERS: Record<string, { width: number; line: string; fill?: string }> = {
  P: { width: 84, line: 'M9.5 100V9.5H50Q74.5 9.5 74.5 34V61H28' },
  L: { width: 74, line: '', fill: 'M0 0H19V81H74A19 19 0 0 1 55 100H0Z' },
  U: { width: 84, line: 'M9.5 0V62Q9.5 90.5 38 90.5H74.5V0' },
  S: { width: 78, line: 'M78 9.5H32Q9.5 9.5 9.5 30V50H68.5V70Q68.5 90.5 46 90.5H0' },
  R: { width: 86, line: 'M9.5 100V9.5H50Q74.5 9.5 74.5 34V56H28', fill: 'M42 72H65L84 100H61Z' },
  O: { width: 84, line: 'M9.5 90.5V34Q9.5 9.5 34 9.5H74.5V66Q74.5 90.5 50 90.5Z' },
};
const GAP = 17;
const WORDS = Object.fromEntries((['plus', 'pro'] as const).map((id) => {
  let x = 0;
  const letters = [...id.toUpperCase()].map((key) => {
    const at = x;
    x += LETTERS[key]!.width + GAP;
    return { key, at };
  });
  return [id, { letters, width: x - GAP }];
})) as Record<PaidPlan, { letters: { key: string; at: number }[]; width: number }>;

/** "FITMELEON PLUS" ou "FITMELEON PRO", com a letra da marca. `size` é a altura da letra. */
export function PlanLogo({ plan, size, color }: { plan: PaidPlan; size: number; color: string }) {
  const { dark } = useTheme();
  const height = size / CAP;
  const trim = (height - size) / 2;
  const { letters, width } = WORDS[plan];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: size }} accessible accessibilityRole="text" accessibilityLabel={`Fitmeleon ${plan === 'plus' ? 'Plus' : 'PRO'}`}>
      <Image source={dark ? NEON : INK} style={{ height, width: height * RATIO, marginVertical: -trim, marginLeft: -trim, marginRight: size * 0.55 - trim }} contentFit="contain" />
      <Svg width={(width / 100) * size} height={size} viewBox={`0 0 ${width} 100`}>
        {letters.map(({ key, at }, i) => (
          <G key={i} x={at}>
            {LETTERS[key]!.line !== '' && <Path d={LETTERS[key]!.line} fill="none" stroke={color} strokeWidth={STEM} />}
            {LETTERS[key]!.fill && <Path d={LETTERS[key]!.fill} fill={color} />}
          </G>
        ))}
      </Svg>
    </View>
  );
}
