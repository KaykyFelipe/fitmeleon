import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { modalityLabel } from '@/components/profile/modality-picker';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, GLIDE, MODALITIES, TIME, type WorkoutModality } from '@/theme';
import { OPTION_FIRST, OPTION_STEP, SPORTS } from '@/workouts/sports';
import { MODALITY_ICON } from './activity-row';

const SIZE = 52;
/** O círculo da opção escolhida cresce de 52 para 66. */
const GROWN = 66 / SIZE;
const STEP = 45;

type OptionProps = { sport: WorkoutModality; order: number; x: number; current: boolean; under: WorkoutModality | null; onPress: () => void };

/** Uma opção: sobe da aba até o lugar dela, com mola. Embaixo do dedo, cresce e ganha o anel branco. */
function Option({ sport, order, x, current, under, onPress }: OptionProps) {
  const reduce = useReduceMotion();
  const out = useSharedValue(reduce ? 1 : 0);
  const up = OPTION_FIRST + order * OPTION_STEP;
  useEffect(() => {
    if (!reduce) out.set(withDelay(order * STEP, withSpring(1, GLIDE)));
  }, [order, out, reduce]);
  const rise = useAnimatedStyle(() => ({
    opacity: Math.min(1, out.get() * 1.6),
    transform: [{ translateY: (1 - out.get()) * up }, { scale: 0.4 + out.get() * 0.6 }],
  }));
  const { color } = MODALITIES[sport];
  const on = under === sport;
  const dim = under !== null && !on;
  const fade = reduce ? null : styles.fade;
  return (
    <Animated.View style={[styles.option, { left: x - SIZE / 2, bottom: up - SIZE / 2, transformOrigin: `${SIZE / 2}px 50%` }, rise]}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={onPress}
        accessibilityRole="menuitem"
        accessibilityLabel={current ? `${modalityLabel(sport)}, aberto agora` : modalityLabel(sport)}>
        <Animated.View
          style={[
            styles.circle, fade,
            { backgroundColor: color, boxShadow: `0 0 ${on ? 34 : 16}px ${color}${on ? 'aa' : '55'}`, transform: [{ scale: on ? GROWN : 1 }] },
          ]}>
          {(on || (current && under === null)) && <Animated.View style={styles.ring} />}
          <MaterialCommunityIcons name={MODALITY_ICON[sport]} size={26} color={colors.onColor} />
        </Animated.View>
        <Animated.Text
          style={[styles.label, fade, { color: dim ? colors.textSecondary : colors.text, transform: [{ scale: on ? 25 / 18 : 1 }, { translateX: on ? 4 : 0 }] }]}
          maxFontSizeMultiplier={1.3}>
          {modalityLabel(sport)}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

type Props = {
  /** Centro da aba, a partir da esquerda da tela. */
  x: number;
  /** Altura do alto da barra, a partir de baixo da tela. */
  bottom: number;
  current: WorkoutModality | null;
  /** Opção embaixo do dedo, com a aba segurada. */
  under: WorkoutModality | null;
  onPick: (sport: WorkoutModality) => void;
  onClose: () => void;
  /** Desfoque da tela de trás. */
  children?: ReactNode;
};

/** Os quatro tipos de treino, em uma coluna acima da aba. Abre no toque, ou segurando a aba e arrastando até um deles. */
export function SportMenu({ x, bottom, current, under, onPick, onClose, children }: Props) {
  const reduce = useReduceMotion();
  useEffect(() => {
    if (Platform.OS === 'web') {
      const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
      document.addEventListener('keydown', key);
      return () => document.removeEventListener('keydown', key);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [onClose]);

  return (
    <Animated.View
      style={StyleSheet.absoluteFill}
      entering={reduce ? undefined : FadeIn.duration(TIME.fade)}
      exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}>
      {children}
      <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar os tipos de treino" />
      <Animated.View style={[styles.options, { bottom }]} accessibilityRole="menu" accessibilityLabel="Tipo de treino">
        {under === null && (
          <Text style={[styles.hint, { left: x - SIZE / 2, bottom: OPTION_FIRST + SPORTS.length * OPTION_STEP - 18 }]} maxFontSizeMultiplier={1.3}>
            Qual é o treino?
          </Text>
        )}
        {SPORTS.map((s, i) => (
          <Option key={s} sport={s} order={i} x={x} current={s === current} under={under} onPress={() => onPick(s)} />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(9, 10, 11, 0.8)', cursor: 'auto' },
  options: { position: 'absolute', left: 0, right: 0, height: 0, pointerEvents: 'box-none' },
  hint: { position: 'absolute', fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary },
  option: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 24, paddingRight: 24 },
  pressed: { opacity: 0.75 },
  circle: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', left: -5, top: -5, right: -5, bottom: -5, borderRadius: SIZE, borderWidth: 2.5, borderColor: colors.text },
  label: { fontFamily: fonts.titleMedium, fontSize: 18, lineHeight: 24, transformOrigin: '0% 50%' },
  fade: { transitionProperty: ['transform', 'color'], transitionDuration: 140 },
});
