import { createContext, useContext, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, SlideInDown, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Glass } from '@/components/glass';
import { HiddenLogo } from '@/components/hidden-logo';
import { Perch } from '@/components/perch';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { fonts, SNAP, themed, TIME, useTheme } from '@/theme';

type Props = {
  visible: boolean;
  /** Tela inteira por cima da folha, na mesma janela: o iPhone se atrapalha com uma janela dentro da outra. O voltar do celular fecha primeiro ela. */
  over?: { view: ReactNode; onClose: () => void } | null;
  title: string;
  /** No lugar do título simples. */
  header?: ReactNode;
  /** A ação da folha, à direita do título. */
  right?: ReactNode;
  /** Cor do assunto: a luz em volta. */
  color?: string;
  /** O camaleão na borda, na cor do assunto. */
  perch?: boolean;
  onClose: () => void;
  children: ReactNode;
};

const RADIUS = 34;
/** A folha flutua: sobra um fio de tela em volta dela. */
const EDGE = 8;

/** Quanto puxar, ou a que velocidade, para a folha descer sozinha. */
const LET_GO = 110;
const FLICK = 900;

/** A lista que rola dentro da folha: só no alto dela puxar para baixo desce a folha. */
const Inside = createContext<{ native: ReturnType<typeof Gesture.Native>; scrolled: SharedValue<number> } | null>(null);

/** Folha de vidro que sobe de baixo, para uma escolha curta ou uma explicação. Fecha puxando para baixo, fora dela ou com o voltar do celular. */
export function Sheet({ visible, over, onClose, ...props }: Props) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={over ? over.onClose : onClose}>
      {/* Uma janela é outra árvore de toques: sem isto, o Android não entende o gesto de puxar. */}
      <GestureHandlerRootView style={styles.fill}>
        <SheetBody open={visible} onClose={onClose} {...props} />
        {over?.view}
        <HiddenLogo />
      </GestureHandlerRootView>
    </Modal>
  );
}

/** A folha sem a janela, para quem já está dentro de um `Modal`: o iPhone não abre uma janela enquanto outra fecha. */
export function SheetBody({ title, header, right, color, perch = false, open = true, onClose, children }: Omit<Props, 'visible' | 'over'> & { open?: boolean }) {
  const { colors } = useTheme();
  const look = useStyles();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  /** Quanto a folha já desceu. */
  const down = useSharedValue(0);
  const tall = useSharedValue(window.height);
  const scrolled = useSharedValue(0);
  /** O que o dedo andou enquanto a lista ainda rolava: não conta para a folha. */
  const spent = useSharedValue(0);
  const closing = useSharedValue(false);
  const native = Gesture.Native();

  /** Quantas vezes a folha desceu até o fim. */
  const [left, setLeft] = useState(0);
  const gone = () => {
    onClose();
    setLeft((n) => n + 1);
  };
  const leave = () => {
    if (closing.get()) return;
    closing.set(true);
    if (reduce) return gone();
    down.set(withTiming(tall.get(), { duration: TIME.fade }, () => scheduleOnRN(gone)));
  };
  // Quem abriu pode não fechar: volta um passo ou ainda está gravando. A folha sobe de novo, senão a janela vazia fica por cima e trava o app.
  useEffect(() => {
    if (!open || !closing.get()) return;
    closing.set(false);
    down.set(withTiming(0, { duration: reduce ? 0 : TIME.swap }));
  }, [left, open, closing, down, reduce]);

  const pull = Gesture.Pan()
    .activeOffsetY([-1000, 6])
    .failOffsetX([-28, 28])
    .simultaneousWithExternalGesture(native)
    .onStart(() => spent.set(0))
    .onUpdate((e) => {
      if (closing.get()) return;
      if (scrolled.get() > 0 && down.get() === 0) spent.set(e.translationY);
      else down.set(Math.max(0, e.translationY - spent.get()));
    })
    .onEnd((e) => {
      if (closing.get() || down.get() === 0) return;
      if (down.get() > LET_GO || e.velocityY > FLICK) scheduleOnRN(leave);
      else down.set(withSpring(0, SNAP));
    });

  const shade = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, down.get() / tall.get()) }));
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: down.get() }] }));

  return (
    <View style={styles.fill}>
      {/* Só o fundo clareia aos poucos: o vidro do iPhone não aceita transparência no caminho. */}
      <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[StyleSheet.absoluteFill, styles.under]}>
        <Animated.View style={[StyleSheet.absoluteFill, look.shade, shade]} />
      </Animated.View>
      <Pressable style={StyleSheet.absoluteFill} onPress={leave} accessibilityRole="button" accessibilityLabel="Fechar" />
      <KeyboardAvoidingView style={styles.low} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <GestureDetector gesture={pull}>
          <Animated.View style={place} onLayout={(e) => tall.set(e.nativeEvent.layout.height)} onAccessibilityEscape={leave}>
            <Animated.View
              entering={reduce ? undefined : SlideInDown.duration(TIME.swap)}
              style={[look.sheet, { marginBottom: Math.max(insets.bottom, EDGE) }, color ? { boxShadow: `0 0 34px ${color}3d` } : null]}>
              {perch && <Perch color={color ?? colors.action} look={{ x: -0.8, y: 0.8 }} />}
              <View style={[StyleSheet.absoluteFill, look.glass]}>
                <Glass radius={RADIUS} thick />
              </View>
              {/* Maior que o risco, para o dedo achar. */}
              <View style={styles.grip}>
                <View style={look.handle} />
              </View>
              {header ?? (
                <View style={look.head}>
                  <Text style={look.title} accessibilityRole="header">
                    {title}
                  </Text>
                  {right}
                </View>
              )}
              <Inside.Provider value={{ native, scrolled }}>{children}</Inside.Provider>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </KeyboardAvoidingView>
    </View>
  );
}

/** A parte da folha que rola. No alto dela, puxar para baixo continua descendo a folha. */
export function SheetScroll({ children, ...props }: Omit<ComponentProps<typeof Animated.ScrollView>, 'onScroll'>) {
  const inside = useContext(Inside);
  const scrolled = inside?.scrolled;
  // A lista saiu rolada: a folha não pode continuar achando que ainda há o que rolar.
  useEffect(() => () => scrolled?.set(0), [scrolled]);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrolled?.set(e.contentOffset.y);
  });
  const list = (
    <Animated.ScrollView bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false} scrollEventThrottle={16} {...props} onScroll={onScroll}>
      {children}
    </Animated.ScrollView>
  );
  return inside ? <GestureDetector gesture={inside.native}>{list}</GestureDetector> : list;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  under: { pointerEvents: 'none' },
  low: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: EDGE, pointerEvents: 'box-none' },
  grip: { height: 24, marginTop: -10, marginHorizontal: -20, alignItems: 'center', justifyContent: 'center' },
});

const useStyles = themed(({ colors }) => ({
  shade: { backgroundColor: colors.backdrop, pointerEvents: 'none' },
  sheet: {
    width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14, paddingTop: 10, paddingBottom: 20, paddingHorizontal: 20, borderRadius: RADIUS,
  },
  glass: { borderRadius: RADIUS, borderWidth: 1, borderColor: colors.hairline, pointerEvents: 'none' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.glassStrong },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: colors.text },
}));
