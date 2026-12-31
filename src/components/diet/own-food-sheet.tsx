import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Sheet, SheetBody } from '@/components/sheet';
import type { OwnFood } from '@/nutrition/diet-store';
import type { Values } from '@/nutrition/foods';
import { fonts, themed, useTheme } from '@/theme';
import { onlyDecimal, parseNumber } from '@/workouts/form';

const FIELDS = [['Calorias', 'kcal', 900], ['Proteína', 'g', 100], ['Carboidrato', 'g', 100], ['Gordura', 'g', 100]] as const;

/** Um alimento que não está na lista, com o que o rótulo diz em 100 g. */
export function OwnFoodSheet({ name: first = '', note, color, bare, onSave, onClose }: { name?: string; note?: string; color: string; bare?: boolean; onSave: (food: OwnFood) => void; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [name, setName] = useState(first);
  const [said, setSaid] = useState(['', '', '', '']);
  const values = said.map((s, i) => parseNumber(s.replace(/,$/, ''), FIELDS[i]![2], 1) ?? 0);
  const body = (
    <>
      {note && <Text style={styles.note}>{note}</Text>}
      <View>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Nome" placeholderTextColor={colors.placeholder} maxLength={40} accessibilityLabel="Nome do alimento" />
      </View>
      <Text style={styles.note}>O que o rótulo diz em 100 g</Text>
      <View style={place.grid}>
        {FIELDS.map(([label, unit], i) => (
          <View key={label} style={place.half}>
            <Text style={styles.label}>
              {label} ({unit})
            </Text>
            <TextInput
              style={styles.input} value={said[i]} onChangeText={(t) => setSaid(said.map((s, k) => (k === i ? onlyDecimal(t) : s)))} placeholder="0" placeholderTextColor={colors.placeholder} keyboardType="decimal-pad" maxLength={5}
              accessibilityLabel={`${label} em 100 gramas`}
            />
          </View>
        ))}
      </View>
      <Cta label="Salvar" color={color} disabled={!name.trim() || values.every((v) => v === 0)} onPress={() => onSave({ name: name.trim(), v: [...values, 0] as Values })} />
    </>
  );
  const props = { title: 'Novo alimento', color, onClose };
  return bare ? <SheetBody {...props}>{body}</SheetBody> : <Sheet visible {...props}>{body}</Sheet>;
}

const place = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, half: { flexGrow: 1, flexBasis: '45%', gap: 4 } });
const useStyles = themed(({ colors }) => ({
  note: { marginTop: -4, fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  label: { marginLeft: 6, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  input: { height: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text },
}));
