import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, MIN_TOUCH, MODALITIES, SPRING, TIME, type WorkoutModality } from '@/theme';
import { chooseSport, SPORTS } from '@/workouts/sport';

const ITEM = 50;
const RING = ITEM + 12;
const GAP = 8;
const STEP = 45;
const MENU_HEIGHT = SPORTS.length * (RING + GAP);

/** Uma opção do leque: desce do botão até o lugar dela, com mola. */
function Option({ sport, order, current, onPress }: { sport: WorkoutModality; order: number; current: boolean; onPress: () => void }) {
  const reduce = useReduceMotion();
  const out = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) out.set(withDelay(order * STEP, withSpring(1, SPRING)));
  }, [order, out, reduce]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, out.get() * 1.6),
    transform: [{ translateY: (out.get() - 1) * (order + 1) * 40 }, { scale: 0.6 + out.get() * 0.4 }],
  }));
  const { color } = MODALITIES[sport];
  return (
    <Animated.View style={style}>
      <Pressable
        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
        onPress={onPress}
        accessibilityRole="menuitem"
        accessibilityLabel={current ? `${modalityLabel(sport)}, aberto agora` : modalityLabel(sport)}>
        <View style={[styles.ring, { borderColor: current ? colors.text : 'transparent' }]}>
          <View style={[styles.circle, { backgroundColor: color, boxShadow: `0 0 16px 1px ${color}66` }]}>
            <MaterialCommunityIcons name={MODALITY_ICON[sport]} size={25} color={colors.onColor} />
          </View>
        </View>
        <Text style={styles.label}>{modalityLabel(sport)}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Botão "Tipo de treino", no alto da área de Treinos. Abre o leque de esportes, e cada um leva à sua área, na sua cor. */
export function SportFan({ sport }: { sport: WorkoutModality }) {
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const button = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null);
  const { color } = MODALITIES[sport];
  const close = () => setAnchor(null);

  const open = () => {
    haptic.tap();
    // Em tela baixa, o leque sobe o que for preciso para caber inteiro.
    button.current?.measureInWindow((x, y, _w, h) => setAnchor({ left: x, top: Math.max(8, Math.min(y + h + 10, window.height - MENU_HEIGHT - 8)) }));
  };

  const pick = (next: WorkoutModality) => {
    haptic.select();
    close();
    chooseSport(next);
  };

  return (
    <>
      <Pressable
        ref={button}
        onPress={open}
        style={({ pressed }) => [styles.button, { borderColor: `${color}80` }, pressed && styles.pressed]}
        accessibilityRole="button"
        aria-expanded={anchor !== null}
        accessibilityLabel={`Tipo de treino: ${modalityLabel(sport)}`}>
        <MaterialCommunityIcons name="swap-horizontal" size={20} color={color} />
        <Text style={styles.buttonText}>Tipo de treino</Text>
        <MaterialCommunityIcons name={anchor ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={anchor !== null} transparent animationType="none" onRequestClose={close}>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar os tipos de treino" />
          {anchor && (
            <View style={[styles.options, anchor]} accessibilityRole="menu">
              {SPORTS.map((s, i) => (
                <Option key={s} sport={s} order={i} current={s === sport} onPress={() => pick(s)} />
              ))}
            </View>
          )}
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: MIN_TOUCH / 2,
    borderWidth: 1, backgroundColor: colors.card,
  },
  buttonText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(11, 12, 13, 0.94)' },
  options: { position: 'absolute', gap: GAP, alignItems: 'flex-start' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 12 },
  pressed: { opacity: 0.7 },
  label: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  /** Sobra em volta do círculo para o anel do esporte aberto. */
  ring: { width: RING, height: RING, borderRadius: RING / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  circle: { width: ITEM, height: ITEM, borderRadius: ITEM / 2, alignItems: 'center', justifyContent: 'center' },
});
