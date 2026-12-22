import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { colors, fonts, MIN_TOUCH } from '@/theme';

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

/** Campo de nome com sugestões, que só aparecem enquanto ele está em uso. */
export function NameInput({ value, onChange, suggest, ...props }: {
  value: string;
  onChange: (name: string) => void;
  suggest: (typed: string) => string[];
  placeholder: string;
  accessibilityLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const options = open ? suggest(value) : [];
  return (
    <View style={styles.name}>
      <Input
        {...props}
        value={value}
        maxLength={60}
        onChangeText={(name) => {
          onChange(name);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        // Espera o toque na sugestão chegar antes de sumir com ela.
        onBlur={() => setTimeout(() => setOpen(false), 180)}
      />
      {options.length > 0 && (
        <View style={styles.options}>
          {options.map((o) => (
            <Pressable
              key={o}
              style={styles.option}
              onPress={() => {
                onChange(o);
                setOpen(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${o}`}>
              <Text style={styles.optionText}>{o}</Text>
            </Pressable>
          ))}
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
  name: { flex: 1, gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.cardBorder },
  optionText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
  icon: { width: MIN_TOUCH, height: 48, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: MIN_TOUCH },
  addText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
});
