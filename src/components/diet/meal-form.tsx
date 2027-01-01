import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { Wheel } from '@/components/wheel';
import { haptic } from '@/lib/haptics';
import { MAX_NAME, missingMeals, namedMeal, type Planned } from '@/nutrition/routine';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { MealMark } from './folder';

const STEP = 15;
const TIMES = Array.from({ length: (24 * 60) / STEP }, (_, i) => `${String(Math.floor((i * STEP) / 60)).padStart(2, '0')}:${String((i * STEP) % 60).padStart(2, '0')}`);
const near = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return Math.min(TIMES.length - 1, Math.round((h! * 60 + m!) / STEP));
};

type Props = {
  /** As que já existem: as sugestões são só as que faltam. */
  have: Planned[];
  /** Sem ela, é uma refeição nova. */
  meal?: Planned;
  color: string;
  onSave: (meal: Planned) => void;
  onRemove?: () => void;
  onClose: () => void;
};

/** Uma refeição: a escolha pronta ou o nome que a pessoa der, e a hora. */
export function MealForm({ have, meal, color, onSave, onRemove, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ready = missingMeals(have);
  const [pick, setPick] = useState<Planned | null>(meal ? null : (ready[0] ?? null));
  const [name, setName] = useState(meal?.name ?? '');
  const [at, setAt] = useState(near(meal?.time ?? pick?.time ?? '10:00'));
  const writes = pick === null;
  const swap = (to: Planned | null) => {
    haptic.select();
    setPick(to);
    if (to) setAt(near(to.time));
  };
  const save = () => {
    const time = TIMES[at]!;
    onSave(meal ? { ...meal, name: name.trim(), time } : pick ? { ...pick, time } : namedMeal(name, time));
    onClose();
  };
  const remove = onRemove && (
    <Pressable
      style={({ pressed }) => [styles.trash, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Excluir ${meal?.name ?? ''}`}
      onPress={() => {
        onRemove();
        onClose();
      }}>
      <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.alert} />
    </Pressable>
  );

  return (
    <Sheet visible title={meal ? 'Editar refeição' : 'Nova refeição'} right={remove} color={color} onClose={onClose}>
      {!writes && (
        <View style={styles.grid} accessibilityRole="radiogroup">
          {ready.map((p) => {
            const on = p === pick;
            return (
              <View key={p.name} style={styles.place}>
                <Tap style={[styles.tile, on && { backgroundColor: color, borderColor: color }]} onPress={() => swap(p)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={p.name}>
                  <MealMark kind={p.kind} color={on ? colors.onColor : color} size={38} />
                  <Text style={[styles.tileName, on && { color: colors.onColor }]} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {p.name}
                  </Text>
                </Tap>
              </View>
            );
          })}
        </View>
      )}
      {writes && (
        <View>
          <TextInput
            style={styles.input} value={name} onChangeText={setName} autoFocus={!meal} placeholder="Nome da refeição" placeholderTextColor={colors.placeholder} maxLength={MAX_NAME} returnKeyType="done" accessibilityLabel="Nome da refeição"
          />
        </View>
      )}
      {!meal && ready.length > 0 && (
        <Pressable style={({ pressed }) => [styles.other, pressed && styles.pressed]} onPress={() => swap(writes ? ready[0]! : null)} accessibilityRole="button">
          <Text style={[styles.otherText, { color }]}>{writes ? 'Escolher da lista' : 'Dar outro nome'}</Text>
        </Pressable>
      )}
      <View style={place.wheel}>
        <Wheel key={pick?.name ?? 'nome'} labels={TIMES} start={at} onChange={setAt} color={color} accessibilityLabel="Horário" />
      </View>
      <Cta label={meal ? 'Salvar' : 'Adicionar'} color={color} disabled={writes && !name.trim()} onPress={save} />
    </Sheet>
  );
}

const place = StyleSheet.create({ wheel: { marginTop: -10, marginBottom: -6 } });
const useStyles = themed(({ colors }) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginHorizontal: -4, rowGap: 8 },
  place: { width: '33.333%', paddingHorizontal: 4 },
  tile: { height: 82, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6, borderRadius: 18, borderCurve: 'continuous', borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  tileName: { fontFamily: fonts.bodySemiBold, fontSize: 13.5, lineHeight: 17, color: colors.text, textAlign: 'center' },
  input: { height: 50, paddingHorizontal: 16, borderRadius: 25, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
  other: { alignSelf: 'center', minHeight: MIN_TOUCH, paddingHorizontal: 16, marginVertical: -8, justifyContent: 'center' },
  otherText: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20 },
  trash: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
}));
