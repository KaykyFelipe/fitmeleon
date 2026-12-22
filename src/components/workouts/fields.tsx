import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import type { IconName } from '@/components/onboarding/controls';
import { colors, fonts, MIN_TOUCH } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { MUSCLES } from '@/workouts/muscles';
import { MoveFigure } from './move-figure';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

export function Input({ style, ...props }: ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={colors.textSecondary} {...props} style={[styles.input, style]} />;
}

/**
 * Campo de nome do exercício. As sugestões aparecem enquanto ele está em uso, com o boneco fazendo o movimento: quem não
 * sabe o nome reconhece pelo desenho. Depois de escolhido, o boneco fica embaixo do campo.
 */
export function NameInput({ value, onChange, suggest, color, clock, children, ...props }: {
  value: string;
  onChange: (name: string) => void;
  suggest: (typed: string) => string[];
  color: string;
  /** Um relógio só para todos os bonecos da tela. */
  clock: SharedValue<number>;
  /** O que fica na mesma linha, à direita do campo. Os bonecos usam a largura toda, embaixo. */
  children?: ReactNode;
  placeholder: string;
  accessibilityLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closing.current), []);
  const options = open ? suggest(value) : [];
  const chosen = findExercise(value);
  return (
    <View style={styles.name}>
      <View style={styles.nameRow}>
        <Input
          {...props}
          style={styles.nameField}
          value={value}
          maxLength={60}
          onChangeText={(name) => {
            onChange(name);
            setOpen(true);
          }}
          onFocus={() => {
            clearTimeout(closing.current);
            setOpen(true);
          }}
          // Espera o toque na sugestão chegar antes de sumir com ela.
          onBlur={() => {
            closing.current = setTimeout(() => setOpen(false), 180);
          }}
        />
        {children}
      </View>
      {chosen && (
        <Pressable
          style={({ pressed }) => [styles.chosen, pressed && styles.pressed]}
          onPress={() => router.push({ pathname: '/exercicio/[id]', params: { id: chosen.id } })}
          accessibilityRole="button"
          accessibilityLabel={`Ver como se faz: ${chosen.name}`}>
          <View style={styles.chosenFigure}>
            <MoveFigure move={chosen.move} load={chosen.load} muscle={chosen.primary} color={color} width={92} height={74} clock={clock} />
          </View>
          <View style={styles.chosenText}>
            <Text style={styles.optionText}>{MUSCLES[chosen.primary]}</Text>
            <Text style={styles.label}>{chosen.equipment}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
        </Pressable>
      )}
      {options.length > 0 && (
        <View style={styles.options}>
          {options.map((o) => {
            const exercise = findExercise(o);
            return (
              <Pressable
                key={o}
                style={({ pressed }) => [styles.option, pressed && { borderColor: color }]}
                // Um toque demorado não pode perder a sugestão no meio do caminho.
                onPressIn={() => clearTimeout(closing.current)}
                onPress={() => {
                  onChange(o);
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={exercise ? `Usar ${o}. ${MUSCLES[exercise.primary]}, ${exercise.equipment}` : `Usar ${o}`}>
                <View style={styles.figure}>
                  {exercise ? (
                    <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={104} height={68} clock={clock} />
                  ) : (
                    <MaterialCommunityIcons name="dumbbell" size={26} color={colors.textSecondary} />
                  )}
                </View>
                <Text style={[styles.optionText, styles.optionName]} numberOfLines={2}>
                  {o}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.icon} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.textSecondary} />
    </Pressable>
  );
}

export function AddButton({ label, onPress, color }: { label: string; onPress: () => void; color: string }) {
  return (
    <Pressable style={styles.add} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name="plus" size={18} color={color} />
      <Text style={[styles.addText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  input: {
    minHeight: 48, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.cardBorder, backgroundColor: colors.background,
    color: colors.text, fontFamily: fonts.body, fontSize: 16, outlineStyle: 'solid', outlineWidth: 0,
  },
  name: { gap: 8 },
  nameRow: { flexDirection: 'row', gap: 8 },
  nameField: { flex: 1, minWidth: 0 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  // Duas por linha: em três, nomes como Desenvolvimento quebram no meio. O máximo mantém todas do mesmo tamanho.
  option: {
    flexGrow: 1, flexBasis: '45%', maxWidth: '49%', gap: 2, padding: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: '#0f1112',
  },
  figure: { height: 70, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text },
  optionName: { textAlign: 'center' },
  chosen: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 8, borderRadius: 14, backgroundColor: '#0f1112' },
  chosenFigure: { width: 100, height: 82, alignItems: 'center', justifyContent: 'center' },
  chosenText: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
  icon: { width: MIN_TOUCH, height: 48, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: MIN_TOUCH },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
});
