import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, type Target } from '@/components/glass';
import { Wire } from '@/components/neon';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { MAX_COMMENT } from '@/feed/post';
import { useReduceMotion } from '@/lib/motion';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { floating, fonts, GLIDE, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { Avatar } from './avatar';

const FACE = 30;
const QUOTE = 52;
const BAR = 46;
const LINE = 21;
const RADIUS = 26;

type Props = {
  field: RefObject<ComponentRef<typeof TextInput> | null>;
  /** A quem a pessoa responde, e o que essa pessoa disse. */
  to: { id: string; name: string; text: string; isPost: boolean };
  me: { id: string | undefined; name: string };
  /** A lista que passa por baixo do campo. */
  behind: Target;
  color: string;
  text: string;
  onChange: (text: string) => void;
  onFocus: () => void;
  busy: boolean;
  message: string | null;
  onSend: () => void;
  /** Leva o texto para a tela inteira de resposta. */
  onExpand: () => void;
};

/** O campo de comentar flutua no fim da tela. Ao toque, abre em um cartão com quem está sendo respondido, ligado por um fio de neon. */
export function Composer({ field, to, me, behind, color, text, onChange, onFocus, busy, message, onSend, onExpand }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const [focused, setFocused] = useState(false);
  // No celular o campo cresce sozinho; no navegador, não.
  const [tall, setTall] = useState(0);
  const body = text.trim();
  const wide = focused || body !== '' || message !== null;
  const open = useSharedValue(0);
  useEffect(() => {
    open.set(reduce ? (wide ? 1 : 0) : wide ? withSpring(1, GLIDE) : withTiming(0, { duration: TIME.fade }));
  }, [open, reduce, wide]);

  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) }));
  const quote = useAnimatedStyle(() => ({ height: Math.max(0, open.get()) * QUOTE, opacity: Math.max(0, open.get() * 1.6 - 0.6) }));
  const bar = useAnimatedStyle(() => ({ height: Math.max(0, open.get()) * BAR, opacity: Math.max(0, open.get() * 1.6 - 0.6) }));
  const face = useAnimatedStyle(() => ({ width: Math.max(0, open.get()) * (FACE + 12), opacity: open.get(), transform: [{ scale: 0.5 + open.get() * 0.5 }] }));
  const rim = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) }));
  const light = lift(color, 0.18);

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: focused ? 'auto' : 'none' }, shade]}>
        <Pressable style={styles.shade} onPress={() => field.current?.blur()} accessibilityRole="button" accessibilityLabel="Fechar o teclado" />
      </Animated.View>
      <View style={[styles.place, { paddingBottom: typing ? 8 : Math.max(insets.bottom, 12) }]}>
        <View style={styles.card}>
          <Glass radius={RADIUS} target={behind} />
          <Animated.View style={[StyleSheet.absoluteFill, styles.rim, { borderColor: `${color}aa`, ...floating(`0 0 22px ${color}33`) }, rim]} />
          <Animated.View style={[styles.quote, quote]} aria-hidden={!wide}>
            <View style={styles.side}>
              <Avatar id={to.id} name={to.name} color={to.isPost ? color : undefined} size={FACE} />
              {wide && <Wire color={color} style={styles.wire} />}
            </View>
            <View style={styles.flex}>
              <Text style={styles.to} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                Respondendo a <Text style={{ color: light }}>{to.name}</Text>
              </Text>
              {to.text !== '' && (
                <Text style={styles.said} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {to.text}
                </Text>
              )}
            </View>
          </Animated.View>
          <View style={styles.write}>
            <Animated.View style={[styles.face, face]}>
              <Avatar id={me.id} name={me.name} color={color} size={FACE} />
            </Animated.View>
            <TextInput
              ref={field}
              style={[styles.input, Platform.OS === 'web' && { height: Math.min(LINE * 5, Math.max(LINE, tall)) }]}
              onContentSizeChange={(e) => Platform.OS === 'web' && setTall(e.nativeEvent.contentSize.height)}
              value={text}
              onChangeText={onChange}
              onFocus={() => {
                onFocus();
                setFocused(true);
              }}
              onBlur={() => setFocused(false)}
              maxLength={MAX_COMMENT}
              multiline
              placeholder={to.isPost ? 'Escreva um comentário' : `Responda a ${to.name}`}
              placeholderTextColor={colors.textSecondary}
              selectionColor={color}
              cursorColor={color}
              accessibilityLabel="Comentário"
            />
          </View>
          {message && <Text style={styles.message}>{message}</Text>}
          <Animated.View style={[styles.bar, bar, { pointerEvents: wide ? 'auto' : 'none' }]} aria-hidden={!wide}>
            <Tap style={styles.expand} onPress={onExpand} accessibilityLabel="Abrir em tela cheia">
              <MaterialCommunityIcons name="arrow-expand" size={20} color={light} />
            </Tap>
            <View style={styles.flex} />
            {text.length > MAX_COMMENT - 100 && <Text style={styles.count}>{MAX_COMMENT - text.length}</Text>}
            <Tap onPress={onSend} disabled={!body || busy} accessibilityLabel="Enviar comentário" accessibilityState={{ disabled: !body, busy }}>
              <View style={[styles.send, { backgroundColor: body ? color : colors.cardBorder }]}>
                {busy ? <ActivityIndicator size="small" color={colors.onColor} /> : <MaterialCommunityIcons name="arrow-up" size={22} color={body ? colors.onColor : colors.textSecondary} />}
              </View>
            </Tap>
          </Animated.View>
        </View>
      </View>
    </>
  );
}

/** Espaço que a lista deixa livre para o campo fechado não cobrir o último comentário. */
export const COMPOSER_SPACE = 92;

const useStyles = themed(({ colors, shadow }) => ({
  flex: { flex: 1, minWidth: 0 },
  shade: { flex: 1, backgroundColor: colors.shade },
  place: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, pointerEvents: 'box-none' },
  card: {
    width: '100%', maxWidth: 540, alignSelf: 'center', borderRadius: RADIUS, paddingHorizontal: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline,
    ...floating(`0 10px 34px ${shadow(0.55)}`),
  },
  rim: { margin: -StyleSheet.hairlineWidth, borderRadius: RADIUS, borderWidth: 1, pointerEvents: 'none' },
  quote: { flexDirection: 'row', gap: 12, overflow: 'hidden' },
  side: { width: FACE, alignItems: 'center', paddingTop: 12, marginLeft: 3 },
  wire: { flex: 1, marginTop: 7, marginBottom: -4 },
  to: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary, marginTop: 11 },
  said: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.soft },
  write: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 48, paddingVertical: 13 },
  face: { height: LINE, marginTop: -1, paddingLeft: 3, justifyContent: 'center' },
  input: { flex: 1, minHeight: LINE, maxHeight: LINE * 5, padding: 0, paddingTop: 0, paddingBottom: 0, fontFamily: fonts.body, fontSize: 16, lineHeight: LINE, color: colors.text, textAlignVertical: 'top' },
  message: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.danger, paddingBottom: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' },
  expand: { width: MIN_TOUCH, height: MIN_TOUCH, marginLeft: -9, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  send: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
}));
