import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { MEAL_KINDS, type MealKind } from '@/nutrition/diet';
import { fonts, themed, useTheme } from '@/theme';
import { MealMark } from './folder';

export const ALL_KINDS = Object.keys(MEAL_KINDS) as MealKind[];
type Props<T extends string> = {
  /** O que dá para tocar, na ordem. `outra` é uma refeição com nome próprio. */
  options: T[];
  on: T[];
  /** Embaixo do nome: a hora, por exemplo. */
  note?: (kind: T) => string | undefined;
  /** Várias ao mesmo tempo, em vez de uma só. */
  multiple?: boolean;
  color: string;
  onPress: (kind: T) => void;
};

/** As refeições do dia em fichas, com o mesmo desenho da orelha das pastas. */
export function MealTiles<T extends MealKind | 'outra'>({ options, on, note, multiple = false, color, onPress }: Props<T>) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.grid} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      {options.map((kind) => {
        const chosen = on.includes(kind);
        const ink = chosen ? colors.onColor : colors.text;
        const under = note?.(kind);
        const name = kind === 'outra' ? 'Outra' : MEAL_KINDS[kind as MealKind].name;
        return (
          <View key={kind} style={styles.place}>
            <Tap style={[styles.tile, chosen && { backgroundColor: color, borderColor: color }]} onPress={() => onPress(kind)} accessibilityRole={multiple ? 'checkbox' : 'radio'} aria-checked={chosen} accessibilityLabel={name}>
              <View style={styles.mark}>{kind === 'outra' ? <MaterialCommunityIcons name="pencil" size={20} color={chosen ? ink : color} /> : <MealMark kind={kind as MealKind} color={chosen ? ink : color} size={34} />}</View>
              <View style={styles.words}>
                <Text style={[styles.name, { color: ink }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
                  {name}
                </Text>
                {under && (
                  <Text style={[styles.note, chosen && { color: ink }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                    {under}
                  </Text>
                )}
              </View>
              {multiple && chosen && <MaterialCommunityIcons name="check-bold" size={14} color={ink} style={styles.check} />}
            </Tap>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 },
  place: { width: '50%', paddingHorizontal: 4 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 56, paddingHorizontal: 11, borderRadius: 18, borderCurve: 'continuous', borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  check: { position: 'absolute', top: 7, right: 8 },
  mark: { width: 34, alignItems: 'center' },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.textSecondary },
}));
