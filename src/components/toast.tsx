import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Glass } from '@/components/glass';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { floating, fonts, GLIDE, themed, TIME, useTheme } from '@/theme';

type Action = { label: string; onPress: () => void };
type Notice = { id: number; text: string; color?: string; bad: boolean; action?: Action };
const RADIUS = 22;
const STAY_MS = 2200;
const STAY_BAD_MS = 4200;
/** Com o que desfazer, dá tempo de ler e tocar. */
const STAY_ACTION_MS = 6000;

let current: Notice | null = null;
let count = 0;
const listeners = new Set<() => void>();
const change = (next: Notice | null) => {
  current = next;
  listeners.forEach((l) => l());
};

/** Aviso curto no alto da tela, com um botão se der para desfazer. Um de cada vez: o novo toma o lugar do que estava. */
export function notify(text: string, { color, bad = false, action }: { color?: string; bad?: boolean; action?: Action } = {}) {
  change({ id: ++count, text, color, bad, action });
  AccessibilityInfo.announceForAccessibility(text);
}

/** Fica uma vez só, por cima de todas as telas. */
export function Notices() {
  const notice = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
  return notice && <Pill key={notice.id} {...notice} />;
}

/** Sai de trás da ilha do iPhone, como uma gota que cai dela, e volta para lá. */
function Pill({ id, text, color: given, bad, action }: Notice) {
  const { colors, shadow } = useTheme();
  const color = bad ? colors.danger : (given ?? colors.action);
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const out = useSharedValue(0);
  const wide = useSharedValue(0);
  useEffect(() => {
    out.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, GLIDE));
    wide.set(reduce ? 1 : withDelay(110, withSpring(1, GLIDE)));
  }, [out, reduce, wide]);
  useEffect(() => {
    const end = () => current?.id === id && change(null);
    const timer = setTimeout(() => out.set(withTiming(0, { duration: TIME.fade }, (done) => done && scheduleOnRN(end))), action ? STAY_ACTION_MS : bad ? STAY_BAD_MS : STAY_MS);
    return () => clearTimeout(timer);
  }, [action, bad, id, out]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, out.get() * 2),
    transform: reduce ? [] : [{ translateY: (1 - out.get()) * -(insets.top + 30) }, { scaleX: 0.35 + wide.get() * 0.65 }, { scale: 0.5 + out.get() * 0.5 }],
  }));
  const words = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, wide.get() * 2 - 0.8)) }));
  return (
    <View style={[styles.place, { top: insets.top + 8 }]}>
      <Animated.View style={[styles.pill, { borderColor: `${color}88`, ...floating(`0 0 18px ${color}44, 0 10px 30px ${shadow(0.5)}`) }, style]}>
        <Glass radius={RADIUS} />
        <Pressable style={styles.row} onPress={() => change(null)} accessibilityRole="alert">
          <Animated.View style={[styles.row, words]}>
            <MaterialCommunityIcons name={bad ? 'alert-circle' : 'check-circle'} size={18} color={color} />
            <Text style={styles.text} maxFontSizeMultiplier={1.3}>
              {text}
            </Text>
          </Animated.View>
        </Pressable>
        {action && (
          <Animated.View style={words}>
            <Pressable
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
              hitSlop={{ top: 12, bottom: 12, left: 4, right: 12 }}
              onPress={() => {
                change(null);
                action.onPress();
              }}
              accessibilityRole="button">
              <Text style={styles.actionText} maxFontSizeMultiplier={1.3}>
                {action.label}
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  place: { position: 'absolute', left: 24, right: 24, alignItems: 'center', pointerEvents: 'box-none' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: 420, paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS, borderWidth: 1 },
  row: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 20, color: colors.text },
  action: { paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: colors.line },
  pressed: { opacity: 0.6 },
  actionText: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 20, color: colors.text },
}));
