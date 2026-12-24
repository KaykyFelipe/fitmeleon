import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { GlassPanel, type Rect } from '@/components/glass-panel';
import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';
import type { Equipment } from '@/workouts/catalog';
import { count } from '@/workouts/describe';
import { Gear } from './gear';

type Props = {
  from: Rect;
  options: { equipment: Equipment; many: number }[];
  value: Equipment[];
  /** Quantos exercícios a lista de trás mostra. */
  many: number;
  color: string;
  onToggle: (e: Equipment) => void;
  onClear: () => void;
  onClose: () => void;
};

/** Os aparelhos soltos no vidro: tocar em um acende a luz embaixo dele. */
export function EquipmentPanel({ from, options, value, many, color, onToggle, onClear, onClose }: Props) {
  const { lift } = useTheme();
  const styles = useStyles();
  const small = useWindowDimensions().width < 350;
  const [look, setLook] = useState({ x: -0.6, y: 0.8 });
  return (
    <GlassPanel from={from} title="Com o que você treina?" detail={count(many, 'exercício', 'exercícios')} color={color} lit={value.length > 0} look={look} onClear={onClear} onClose={onClose}>
      <View style={styles.wall}>
        {options.map(({ equipment, many: here }, i) => {
          const on = value.includes(equipment);
          const none = here === 0 && !on;
          return (
            <View key={equipment} style={styles.cell}>
              <Tap
                onPress={() => {
                  setLook({ x: (i % 3) - 1, y: Math.min(1, 0.4 + Math.floor(i / 3) * 0.3) });
                  onToggle(equipment);
                }}
                disabled={none} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={`${equipment}, ${count(here, 'exercício', 'exercícios')}`}>
                <View style={[styles.item, none && styles.off]}>
                  <View style={styles.stage}>
                    {on && <View style={[styles.light, { backgroundColor: `${color}66`, boxShadow: `0 0 26px 12px ${color}88` }]} />}
                    <Gear equipment={equipment} size={78} />
                  </View>
                  <Text style={[styles.name, small && styles.small, on && { fontFamily: fonts.title, color: lift(color, 0.45) }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
                    {equipment}
                  </Text>
                  <Text style={styles.many} maxFontSizeMultiplier={1.2}>
                    {here}
                  </Text>
                </View>
              </Tap>
            </View>
          );
        })}
      </View>
    </GlassPanel>
  );
}

const useStyles = themed(({ colors }) => ({
  wall: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingBottom: 14 },
  cell: { width: '33.33%' },
  item: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 3 },
  off: { opacity: 0.3 },
  stage: { width: 92, height: 84, alignItems: 'center', justifyContent: 'center' },
  /** O chão aceso debaixo do aparelho. */
  light: { position: 'absolute', bottom: 12, width: 44, height: 30, borderRadius: 22, transform: [{ scaleY: 0.7 }] },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 19, color: colors.text },
  small: { fontSize: 12.5, letterSpacing: -0.3 },
  many: { fontFamily: fonts.number, fontSize: 12.5, lineHeight: 16, color: colors.soft },
}));
