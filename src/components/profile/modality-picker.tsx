import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef, useState, type ComponentRef } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Glass } from '@/components/glass';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { MODALITY_ORDER } from '@/profile/stats';
import { fonts, MIN_TOUCH, MODALITIES, themed, useTheme, type WorkoutModality } from '@/theme';
import { MORE_SPORTS, type SportId } from '@/workouts/more-sports';

const MENU_RADIUS = 16;

/** Fora dos posts, "Treino" aparece como Musculação, para não confundir com as outras modalidades. Um dos outros esportes vai com o próprio nome. */
export const modalityLabel = (m: WorkoutModality, sport?: { id: SportId }) => (sport ? MORE_SPORTS[sport.id].label : m === 'gym' ? 'Musculação' : MODALITIES[m].label);

type Props = { value: WorkoutModality; onChange: (m: WorkoutModality) => void };

/** Pílula com a modalidade do card Esta semana; o toque abre as opções logo abaixo. */
export function ModalityPicker({ value, onChange }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const button = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);
  const close = () => setAnchor(null);

  const open = () =>
    button.current?.measureInWindow((x, y, w, h) => setAnchor({ top: y + h + 6, right: Math.max(8, window.width - x - w) }));

  return (
    <>
      <Pressable
        ref={button}
        onPress={open}
        style={styles.pill}
        accessibilityRole="button"
        aria-expanded={anchor !== null}
        accessibilityLabel={`Modalidade: ${modalityLabel(value)}`}>
        <View style={[styles.dot, { backgroundColor: modalities[value].color }]} />
        <Text style={styles.text}>{modalityLabel(value)}</Text>
        <MaterialCommunityIcons name={anchor ? 'chevron-up' : 'chevron-down'} size={18} color={colors.text} />
      </Pressable>

      <Modal visible={anchor !== null} transparent animationType="none" onRequestClose={close}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fechar" />
        {anchor && (
          <Animated.View entering={reduce ? undefined : FadeInUp.duration(160)} style={[styles.menu, anchor]}>
            <Glass radius={MENU_RADIUS} />
            {MODALITY_ORDER.map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  onChange(m);
                  close();
                }}
                style={[styles.option, m === value && styles.optionActive]}
                accessibilityRole="menuitem"
                accessibilityLabel={modalityLabel(m)}>
                <View style={[styles.dot, { backgroundColor: modalities[m].color }]} />
                <Text style={styles.text}>{modalityLabel(m)}</Text>
              </Pressable>
            ))}
          </Animated.View>
        )}
      </Modal>
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: MIN_TOUCH / 2,
    backgroundColor: colors.background, borderWidth: 1, borderColor: colors.cardBorder,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  menu: {
    position: 'absolute', width: 168, padding: 6, gap: 2, borderRadius: MENU_RADIUS, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline,
  },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH, paddingHorizontal: 12, borderRadius: 10 },
  optionActive: { backgroundColor: colors.veil },
}));
