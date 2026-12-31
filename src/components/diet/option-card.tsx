import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Tap } from '@/components/tap';
import { formatNumber } from '@/lib/format';
import { optionText, type Option } from '@/nutrition/diet';
import { sumOf } from '@/nutrition/foods';
import { fonts } from '@/theme';
import { Plate } from './art';
import { INK } from './folder';

/** O laranja de um cartão, do claro ao vivo. */
export function Fill() {
  const id = useSvgId('laranja');
  return (
    <View style={StyleSheet.absoluteFill} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor="#ffa63d" />
            <Stop offset="1" stopColor="#ff7d24" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Uma opção de refeição: o que tem, as calorias e o prato saindo pela direita. */
export function OptionCard({ option, name, done = false, small = false, onPress }: { option: Option; name: string; done?: boolean; small?: boolean; onPress: () => void }) {
  const kcal = sumOf(option.items)[0];
  const size = small ? 108 : 176;
  return (
    <Tap style={[styles.card, { height: small ? 100 : 176 }]} onPress={onPress} accessibilityLabel={`${name}: ${optionText(option.items)}. ${Math.round(kcal)} calorias${done ? '. Comida hoje' : ''}`}>
      <Fill />
      <View style={[styles.plate, { right: small ? -14 : -30, top: (small ? 100 : 176) / 2 - size * 0.476 }]}>
        <Plate items={option.items} size={size} />
      </View>
      <View style={styles.words}>
        <View style={styles.line}>
          <Text style={[styles.name, small && styles.nameSmall]} maxFontSizeMultiplier={1.1}>
            {name}
          </Text>
          {done && <MaterialCommunityIcons name="check-bold" size={18} color={INK} />}
        </View>
        <Text style={styles.text} numberOfLines={small ? 1 : 3} maxFontSizeMultiplier={1.1}>
          {optionText(option.items)}
        </Text>
        <Text style={[styles.kcal, small && styles.kcalSmall]} maxFontSizeMultiplier={1.1}>
          {formatNumber(kcal, 0)}
          <Text style={styles.unit}> kcal</Text>
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderCurve: 'continuous', overflow: 'hidden' },
  plate: { position: 'absolute' },
  words: { flex: 1, width: '60%', paddingVertical: 15, paddingLeft: 18 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: { fontFamily: fonts.title, fontSize: 23, lineHeight: 28, letterSpacing: -0.4, color: INK },
  nameSmall: { fontSize: 18, lineHeight: 22 },
  text: { marginTop: 3, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: INK },
  kcal: { marginTop: 'auto', fontFamily: fonts.title, fontSize: 26, lineHeight: 30, letterSpacing: -0.5, color: INK, fontVariant: ['tabular-nums'] },
  kcalSmall: { fontSize: 19, lineHeight: 23 },
  unit: { fontFamily: fonts.bodySemiBold, fontSize: 14, letterSpacing: 0 },
});
