import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { fonts, mix, themed, useTheme } from '@/theme';
import { SPORT, SPORT_GROUPS, type Sport } from '@/workouts/sports';

const ROUND = 62;

type Props = {
  /** Marcados: os escolhidos ou os que já estão na página. */
  chosen: Sport[];
  /** Escolher vários de uma vez: os que não estão marcados ficam claros. */
  many?: boolean;
  onPick: (sport: Sport) => void;
};

/** Os esportes do app, por grupo, cada um na sua cor. */
export function SportCatalog({ chosen, many = false, onPick }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.groups}>
      {SPORT_GROUPS.map(({ title, sports }) => (
        <View key={title}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <View style={styles.row}>
            {sports.map((s) => {
              const { label, icon, type } = SPORT[s];
              const { color } = modalities[type];
              const on = chosen.includes(s);
              const full = on || !many;
              return (
                <View key={s} style={styles.cell}>
                  <Tap
                    style={styles.item} onPress={() => onPick(s)} accessibilityRole={many ? 'checkbox' : 'button'} aria-checked={many ? on : undefined}
                    accessibilityLabel={!many && on ? `${label}. Já está na sua página` : label}>
                    <View style={[styles.round, { backgroundColor: full ? color : mix(color, colors.background, 0.84) }]}>
                      <MaterialCommunityIcons name={icon} size={31} color={full ? colors.onColor : color} />
                      {on && (
                        <View style={styles.check}>
                          <MaterialCommunityIcons name="check-bold" size={13} color={colors.background} />
                        </View>
                      )}
                    </View>
                    <Text style={styles.label} numberOfLines={2} maxFontSizeMultiplier={1.15}>
                      {label}
                    </Text>
                  </Tap>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  groups: { gap: 26 },
  title: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.textSecondary, marginLeft: 6, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 },
  cell: { width: '25%' },
  item: { alignItems: 'center', gap: 7, paddingHorizontal: 2 },
  round: { width: ROUND, height: ROUND, borderRadius: ROUND / 2, alignItems: 'center', justifyContent: 'center' },
  check: {
    position: 'absolute', right: -3, top: -3, width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.background,
    backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center',
  },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 16, color: colors.text, textAlign: 'center' },
}));
