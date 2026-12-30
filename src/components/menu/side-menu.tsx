import { useIsFocused } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Face } from '@/components/face';
import { useHomeCompact } from '@/components/hide-on-scroll';
import { Pressable } from '@/components/pressable';
import { useAuth } from '@/lib/auth';
import { drawerAt, staysOpen } from '@/lib/drawer';
import { useReduceMotion } from '@/lib/motion';
import { useMe } from '@/profile/me';
import { SHUT, themed } from '@/theme';
import { FaceRing } from './face-ring';
import { MenuPanel } from './menu-panel';
import { HOME_FACE, HOME_FACE_LEFT, homeFaceTop, MENU_FACE, MENU_FACE_LEFT, menuFaceTop } from './place';
import { menuAt, menuLanded, menuWidth, moveMenu, useMenu, wantMenu } from './state';

/** Canto do Início quando ele está de lado. */
const CORNER = 38;
/** Depois de abrir o app, o menu se monta com calma: na primeira vez ele já abre inteiro. */
const EARLY_MS = 1500;

/** Arrastar para a esquerda fecha, em cima do menu ou do que sobrou do Início. */
function useClosing(width: number, reduce: boolean) {
  const from = useSharedValue(1);
  return Gesture.Pan()
    .activeOffsetX([-10, 1000])
    .failOffsetY([-16, 16])
    .onStart((e) => from.set(menuAt.get() - e.translationX / width))
    .onUpdate((e) => menuAt.set(drawerAt(from.get(), e.translationX, width)))
    .onEnd((e, done) => {
      const open = staysOpen(menuAt.get(), done ? e.velocityX : 0);
      menuAt.set(reduce ? Number(open) : withSpring(Number(open), { ...SHUT, velocity: e.velocityX / width }));
      scheduleOnRN(menuLanded, open);
    });
}

/** A foto no caminho entre o canto do Início e o alto do menu, com o aro girando. */
function FlyingFace({ name, url, away }: { name: string; url: string | null; /** O cabeçalho está recolhido: ela vem de fora da tela. */ away: boolean }) {
  const { top } = useSafeAreaInsets();
  // As contas de lugar são feitas aqui: dentro da animação, uma função comum faz o app fechar no celular.
  const start = away ? -MENU_FACE : homeFaceTop(top);
  const end = menuFaceTop(top);
  const place = useAnimatedStyle(() => {
    const p = menuAt.get();
    const go = (a: number, b: number) => a + (b - a) * p;
    return {
      opacity: p > 0 ? 1 : 0,
      transform: [
        { translateX: go(HOME_FACE_LEFT, MENU_FACE_LEFT) }, { translateY: go(start, end) }, { scale: go(HOME_FACE / MENU_FACE, 1) },
      ],
    };
  }, [start, end]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${menuAt.get() * 180}deg` }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ rotate: `${-menuAt.get() * 180}deg` }] }));
  return (
    <Animated.View style={[styles.face, place]} aria-hidden>
      <Animated.View style={turn}>
        <FaceRing size={MENU_FACE}>
          {(size) => (
            <Animated.View style={still}>
              <Face name={name} url={url} size={size} />
            </Animated.View>
          )}
        </FaceRing>
      </Animated.View>
    </Animated.View>
  );
}

/** O menu lateral mora atrás das abas: elas vão para a direita, com a barra e tudo, e ele aparece. */
export function SideMenu({ children }: { children: ReactNode }) {
  const look = useStyles();
  const { width: screen } = useWindowDimensions();
  const width = menuWidth(screen);
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const { user } = useAuth();
  const me = useMe(user?.uid);
  const compact = useHomeCompact();
  const { open, wanted } = useMenu();

  useEffect(() => {
    const timer = setTimeout(wantMenu, EARLY_MS);
    return () => clearTimeout(timer);
  }, []);
  // Sair da conta ou recarregar com o menu aberto não pode deixar a tela de lado.
  useEffect(() => () => moveMenu(false, true), []);
  useEffect(() => {
    if (!open || !focused) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      moveMenu(false, reduce);
      return true;
    });
    return () => back.remove();
  }, [focused, open, reduce]);

  const push = useAnimatedStyle(() => {
    const p = menuAt.get();
    return { borderRadius: Math.min(1, p * 4) * CORNER, transform: [{ translateX: p * width }] };
  }, [width]);
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, menuAt.get()) }));
  const overMenu = useClosing(width, reduce);
  const overHome = useClosing(width, reduce);

  return (
    <View style={look.fill}>
      {wanted && (
        <GestureDetector gesture={overMenu} touchAction="pan-y">
          <View style={[styles.panel, { width, pointerEvents: open ? 'auto' : 'none' }]} aria-hidden={!open} onAccessibilityEscape={() => moveMenu(false, reduce)}>
            <MenuPanel width={width} name={me.name} badge={me.badge} open={open} />
          </View>
        </GestureDetector>
      )}
      <Animated.View style={[look.home, push]}>
        <View style={styles.fill} aria-hidden={open}>
          {children}
        </View>
        <Animated.View style={[StyleSheet.absoluteFill, look.shade, { pointerEvents: open ? 'auto' : 'none' }, shade]}>
          {open && (
            <GestureDetector gesture={overHome} touchAction="pan-y">
              <View style={styles.fill} collapsable={false}>
                <Pressable style={styles.fill} onPress={() => moveMenu(false, reduce)} accessibilityRole="button" accessibilityLabel="Fechar o menu" />
              </View>
            </GestureDetector>
          )}
        </Animated.View>
      </Animated.View>
      <FlyingFace name={me.name} url={me.url} away={compact} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  panel: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  face: { position: 'absolute', left: 0, top: 0, width: MENU_FACE, height: MENU_FACE, transformOrigin: '0 0', pointerEvents: 'none' },
});

const useStyles = themed(({ colors }) => ({
  fill: { flex: 1, overflow: 'hidden', backgroundColor: colors.background },
  home: { flex: 1, overflow: 'hidden', backgroundColor: colors.background },
  shade: { backgroundColor: colors.shade, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline },
}));
