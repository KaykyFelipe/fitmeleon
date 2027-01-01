import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Reveal } from '@/components/onboarding/reveal';
import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { MAX_ROUTINE, type Move, type Planned } from '@/nutrition/routine';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { MealMark } from './folder';
import { MealForm } from './meal-form';

/** As refeições do dia com o horário. Tocar edita; o X tira; embaixo, adiciona. */
export function RoutineList({ value, color, onMove }: { value: Planned[]; color: string; onMove: (move: Move) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [open, setOpen] = useState<Planned | 'new' | null>(null);
  const edited = open === 'new' ? undefined : (open ?? undefined);
  const drop = (meal: Planned) => {
    haptic.tap();
    onMove({ from: meal, to: null });
  };
  return (
    <View style={styles.list}>
      {value.map((m, i) => (
        <Reveal key={`${m.name} ${m.time}`} index={Math.min(i + 2, 6)}>
          <View style={styles.row}>
            <Pressable style={({ pressed }) => [styles.meal, pressed && styles.pressed]} onPress={() => setOpen(m)} accessibilityRole="button" accessibilityLabel={`${m.name}, ${m.time}. Editar`}>
              <MealMark kind={m.kind} color={color} size={36} />
              <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {m.name}
              </Text>
              <Text style={[styles.time, { color }]} maxFontSizeMultiplier={1.2}>
                {m.time}
              </Text>
            </Pressable>
            {value.length > 1 && (
              <Pressable style={({ pressed }) => [styles.drop, pressed && styles.pressed]} onPress={() => drop(m)} accessibilityRole="button" accessibilityLabel={`Excluir ${m.name}`}>
                <MaterialCommunityIcons name="close" size={19} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </Reveal>
      ))}
      {value.length < MAX_ROUTINE && (
        <Reveal index={6}>
          <Pressable style={({ pressed }) => [styles.add, pressed && styles.pressed]} onPress={() => setOpen('new')} accessibilityRole="button">
            <MaterialCommunityIcons name="plus" size={20} color={color} />
            <Text style={styles.addText}>Adicionar refeição</Text>
          </Pressable>
        </Reveal>
      )}
      {open && (
        <MealForm
          have={value} meal={edited} color={color} onClose={() => setOpen(null)} onSave={(to) => onMove({ from: edited ?? null, to })}
          onRemove={edited && value.length > 1 ? () => drop(edited) : undefined}
        />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', height: 56, borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.card },
  meal: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 8 },
  name: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  time: { fontFamily: fonts.title, fontSize: 18, lineHeight: 23, fontVariant: ['tabular-nums'] },
  drop: { width: MIN_TOUCH, height: '100%', alignItems: 'center', justifyContent: 'center' },
  add: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 18, borderCurve: 'continuous', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  pressed: { opacity: 0.6 },
}));
