import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { OptionCard } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { periodOf, PERIODS, type PeriodId } from '@/profile/panel';
import { fonts, themed, useTheme } from '@/theme';
import { shortDate } from '@/workouts/describe';

/** O período do painel. Fica no alto porque muda a tela toda; as opções sobem numa folha, com as datas de cada uma. */
export function PeriodPicker({ value, onChange, now }: { value: PeriodId; onChange: (id: PeriodId) => void; now: Date }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const { label } = PERIODS.find((p) => p.value === value) ?? PERIODS[0];
  return (
    <>
      <Tap style={styles.pill} hitSlop={4} onPress={() => setOpen(true)} accessibilityLabel={`Período: ${label}. Trocar`}>
        <Text style={styles.text}>{label}</Text>
        <MaterialCommunityIcons name="chevron-down" size={18} color={colors.textSecondary} />
      </Tap>
      <Sheet visible={open} title="Período" onClose={() => setOpen(false)}>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {PERIODS.map((p) => (
            <OptionCard
              key={p.value}
              label={p.label}
              hint={`De ${shortDate(periodOf(p.value, now).from, now)} até hoje`}
              selected={p.value === value}
              onPress={() => {
                setOpen(false);
                onChange(p.value);
              }}
            />
          ))}
        </View>
      </Sheet>
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 38, paddingLeft: 15, paddingRight: 10, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, lineHeight: 18, color: colors.text },
  options: { gap: 10 },
}));
