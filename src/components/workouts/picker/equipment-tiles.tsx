import { ScrollView, Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { Gear } from './gear';

type Props = { names: string[]; value: string; color: string; /** Já estão na ficha: não dá para trocar por elas. */ taken?: string[]; onChange: (name: string) => void };

/** O mesmo exercício com cada aparelho, lado a lado. O escolhido fica com a luz acesa embaixo. */
export function EquipmentTiles({ names, value, color, taken = [], onChange }: Props) {
  const { lift } = useTheme();
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Equipamento">
      {names.map((n) => {
        const equipment = findExercise(n)?.equipment ?? 'Outros';
        const on = n === value;
        const off = !on && taken.includes(n);
        return (
          <Tap key={n} onPress={() => onChange(n)} disabled={off} accessibilityRole="radio" aria-checked={on} accessibilityLabel={off ? `${equipment}, já está na ficha` : equipment}>
            <View style={[styles.tile, off && styles.off]}>
              <View style={styles.stage}>
                {on && <View style={[styles.light, { backgroundColor: `${color}66`, boxShadow: `0 0 18px 8px ${color}88` }]} />}
                <Gear equipment={equipment} size={56} />
              </View>
              <Text style={[styles.text, on && { fontFamily: fonts.title, color: lift(color, 0.45) }]} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                {equipment}
              </Text>
            </View>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const useStyles = themed(({ colors }) => ({
  // Até a borda da folha, para o último aparelho não parecer cortado.
  scroll: { marginHorizontal: -20, flexGrow: 0 },
  row: { flexGrow: 1, justifyContent: 'center', gap: 4, paddingHorizontal: 16 },
  tile: { minWidth: 80, paddingHorizontal: 4, alignItems: 'center', gap: 4 },
  off: { opacity: 0.35 },
  stage: { width: 68, height: 62, alignItems: 'center', justifyContent: 'center' },
  light: { position: 'absolute', bottom: 8, width: 32, height: 22, borderRadius: 16, transform: [{ scaleY: 0.7 }] },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, lineHeight: 18, color: colors.soft },
}));
