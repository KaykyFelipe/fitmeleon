import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const FADE = { transitionProperty: ['backgroundColor', 'borderColor', 'opacity', 'transform'] as string[], transitionDuration: 220 };

type CtaProps = { label: string; onPress: () => void; disabled?: boolean; busy?: boolean; color?: string; icon?: IconName };

export function Cta({ label, onPress, disabled = false, busy = false, color: given, icon }: CtaProps) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const off = disabled || busy;
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button">
      {({ pressed }) => (
        <Animated.View
          style={[styles.cta, FADE, { backgroundColor: disabled ? colors.cardBorder : color, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
          {busy ? (
            <ActivityIndicator color={colors.onColor} />
          ) : (
            <>
              {icon && <MaterialCommunityIcons name={icon} size={24} color={disabled ? colors.textSecondary : colors.onColor} />}
              <Text style={[styles.ctaText, disabled && styles.ctaTextOff]}>{label}</Text>
            </>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable style={styles.textButton} onPress={onPress} disabled={disabled} accessibilityRole="button">
      <Text style={styles.textButtonLabel}>{label}</Text>
    </Pressable>
  );
}

type OptionProps = {
  label: string;
  hint?: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
  color?: string;
  /** Várias escolhas (caixa) ou uma só (rádio). */
  multiple?: boolean;
};

export function OptionCard({ label, hint, icon, selected, onPress, color: given, multiple = false }: OptionProps) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole={multiple ? 'checkbox' : 'radio'} aria-checked={selected} accessibilityLabel={label}>
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.option,
            FADE,
            {
              borderColor: selected ? color : colors.cardBorder,
              backgroundColor: selected ? `${color}26` : colors.card,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}>
          {icon && <MaterialCommunityIcons name={icon} size={22} color={selected ? color : colors.textSecondary} />}
          <View style={styles.flex}>
            <Text style={styles.optionLabel}>{label}</Text>
            {hint && <Text style={styles.optionHint}>{hint}</Text>}
          </View>
          <Animated.View style={[styles.check, FADE, { backgroundColor: color, opacity: selected ? 1 : 0, transform: [{ scale: selected ? 1 : 0.3 }] }]}>
            <MaterialCommunityIcons name="check" size={16} color={colors.onColor} />
          </Animated.View>
        </Animated.View>
      )}
    </Pressable>
  );
}

export function Chip({ label, icon, selected, onPress, color: given, single = false }: Omit<OptionProps, 'hint' | 'multiple'> & { single?: boolean }) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole={single ? 'radio' : 'checkbox'} aria-checked={selected} accessibilityLabel={label}>
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.chip,
            FADE,
            {
              backgroundColor: selected ? color : colors.card,
              borderColor: selected ? color : colors.cardBorder,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            },
          ]}>
          {icon && <MaterialCommunityIcons name={icon} size={18} color={selected ? colors.onColor : colors.textSecondary} />}
          <Text style={[styles.chipText, selected && { color: colors.onColor }]}>{label}</Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

export const ChipRow = ({ children }: { children: ReactNode }) => {
  const styles = useStyles();
  return <View style={styles.chipRow}>{children}</View>;
};

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" aria-checked={o.value === value}>
          <Animated.View style={[styles.segment, FADE, { backgroundColor: o.value === value ? colors.text : `${colors.text}00` }]}>
            <Text style={[styles.segmentText, o.value === value && { color: colors.onColor }]}>{o.label}</Text>
          </Animated.View>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  cta: { flexDirection: 'row', gap: 8, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  ctaText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
  ctaTextOff: { color: colors.textSecondary },
  textButton: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  textButtonLabel: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 16, borderWidth: 1.5,
  },
  optionLabel: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  optionHint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5,
  },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  segmented: {
    flexDirection: 'row', alignSelf: 'center', padding: 4, borderRadius: 26, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  segment: { minHeight: 40, minWidth: 64, paddingHorizontal: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.textSecondary },
}));
