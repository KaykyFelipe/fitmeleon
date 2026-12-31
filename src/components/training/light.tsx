import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';

/**
 * A luz do esporte desce do alto da tela, por trás da ilha do iPhone. Só enfeite.
 * Fica fora da rolagem, que começa em `insets.top`: do iOS 26 em diante, o sistema cobre com uma faixa opaca
 * o que a rolagem mostra embaixo da hora e da bateria.
 */
export function Light({ color, strength = 0.3 }: { color: string; strength?: number }) {
  const id = useSvgId('luz');
  return (
    <View style={styles.light}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="-12%" rx="130%" ry="100%">
            <Stop offset="0" stopColor={color} stopOpacity={strength} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 330, pointerEvents: 'none' },
});
