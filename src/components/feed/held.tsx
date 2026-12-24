import { useEffect, useEffectEvent, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { notify } from '@/components/toast';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { isDemo } from '@/profile/demo';
import { themed, TIME, useTheme } from '@/theme';
import type { Spot } from './drop';
import type { Finger, Frame, Lifted } from './lift';
import { PostMenu, type Target } from './post-menu';

/** Tempo segurando até o post se soltar da lista. */
const HOLD = 300;

type Row = {
  /** Abre as opções no ponto tocado, sem levantar o post. */
  menu: (e: GestureResponderEvent) => void;
  /** O toque curto. Depois de segurar, soltar o dedo não conta como toque. */
  tapped: (run?: () => void) => (() => void) | undefined;
};

type Props = {
  target: Target;
  uid: string | undefined;
  mine: boolean;
  canDelete?: boolean;
  /** O que o cartão mostra: o próprio post, com as respostas embaixo. */
  preview: (width: number) => ReactNode;
  /** Foto ou mapa: segurar em cima levanta só ele. */
  media?: { box: RefObject<ComponentRef<typeof View> | null>; radius: number; preview: (width: number) => ReactNode };
  /** Tocar no cartão levantado. */
  onOpen?: () => void;
  remove: () => Promise<void>;
  /** A tela que mostra só este post fecha antes de ele ser apagado. */
  onDeleted?: () => void;
  children: (row: Row) => ReactNode;
  /** O que abre por cima da tela e também exclui, como a foto do post. Fica fora da área de toque. */
  over?: (erase: () => void) => ReactNode;
};

const Over = ({ show, erase }: { show: (erase: () => void) => ReactNode; erase: () => void }) => show(erase);

const frameOf = (box: ComponentRef<typeof View> | null | undefined) =>
  new Promise<Frame | null>((done) => (box ? box.measureInWindow((x, y, width, height) => done(width > 0 ? { x, y, width, height } : null)) : done(null)));

/** Um post ou comentário que se deixa segurar: cresce debaixo do dedo, se solta da lista e abre as opções. Excluído, apaga e a lista fecha o espaço. */
export function Held({ target, uid, mine, canDelete, preview, media, onOpen, remove, onDeleted, children, over }: Props) {
  const { shadow } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const press = useSharedValue(0);
  const finger = useSharedValue<Finger>({ x: 0, y: 0, on: false });
  const off = useSharedValue(0);
  const shut = useSharedValue(0);
  const height = useSharedValue(0);
  const [open, setOpen] = useState<{ spot: Spot; lifted?: Lifted } | null>(null);
  const [away, setAway] = useState(false);
  const [real, setReal] = useState(0);
  const held = useSharedValue(false);
  const [grab, setGrab] = useState<Spot | null>(null);
  const signed = Boolean(uid) || isDemo();

  const lift = useEffectEvent(async ({ x, y }: Spot) => {
    if (!signed) return;
    haptic.tap();
    const [row, picture] = await Promise.all([frameOf(box.current), frameOf(media?.box.current)]);
    if (!row) return;
    // Ele já cresceu um pouco debaixo do dedo: o desenho do cartão usa a largura de verdade, senão o texto quebraria em outro lugar.
    const grown = real > 0 ? row.width / real : 1;
    const at = (frame: Frame) => ({ frame, width: Math.round(frame.width / grown) });
    const inside = picture && x >= picture.x && x <= picture.x + picture.width && y >= picture.y && y <= picture.y + picture.height;
    const lifted: Lifted =
      media && picture && inside
        ? { ...at(picture), radius: media.radius, bare: true, finger, preview: media.preview(at(picture).width), onReady: () => {} }
        : { ...at(row), radius: 0, finger, preview: preview(at(row).width), onReady: () => setAway(true) };
    setOpen({ spot: { x, y }, lifted });
  });
  useEffect(() => {
    if (grab) void lift(grab);
  }, [grab]);
  const release = () => setTimeout(() => held.set(false), 60);

  const hold = Gesture.Pan()
    .activateAfterLongPress(HOLD)
    .shouldCancelWhenOutside(false)
    // Só depois de um instante, para nada se mexer quando a pessoa está só rolando.
    .onBegin(() => press.set(withDelay(TIME.touch, withTiming(1, { duration: HOLD - TIME.touch }))))
    .onStart((e) => {
      finger.set({ x: e.absoluteX, y: e.absoluteY, on: true });
      held.set(true);
      scheduleOnRN(setGrab, { x: e.absoluteX, y: e.absoluteY });
    })
    .onUpdate((e) => finger.set({ x: e.absoluteX, y: e.absoluteY, on: true }))
    .onFinalize(() => {
      finger.set({ x: finger.get().x, y: finger.get().y, on: false });
      press.set(withTiming(0, { duration: TIME.fade }));
      scheduleOnRN(release);
    });

  const erase = async () => {
    // A tela só dele sai antes: ela não teria mais o que mostrar.
    if (onDeleted) onDeleted();
    else if (!reduce) {
      const frame = await frameOf(box.current);
      height.set(frame?.height ?? 0);
      // Um tubo de neon que falha e apaga. Só então a lista fecha o espaço.
      off.set(withSequence(withTiming(0.75, { duration: 45 }), withTiming(0.15, { duration: 55 }), withTiming(0.85, { duration: 45 }), withTiming(0.4, { duration: 45 }), withTiming(1, { duration: TIME.fade })));
      shut.set(withDelay(TIME.swap, withTiming(1, { duration: 260 })));
      await new Promise((done) => setTimeout(done, TIME.swap + 270));
    }
    const what = target.commentId ? 'Comentário' : 'Post';
    try {
      await remove();
      notify(`${what} excluído`);
    } catch (error) {
      const late = error instanceof Error && error.message === 'tempo esgotado';
      notify(late ? `Sem internet. O ${what.toLowerCase()} some quando ela voltar.` : 'Não deu para excluir. Confira a internet e tente de novo.', { bad: true });
      off.set(withTiming(0, { duration: TIME.fade }));
      shut.set(withTiming(0, { duration: TIME.fade }));
    }
  };

  const raised = useAnimatedStyle(() => ({ transform: [{ scale: reduce ? 1 : 1 + press.get() * 0.022 }], zIndex: press.get() > 0 ? 1 : 0 }));
  const lit = useAnimatedStyle(() => ({ opacity: press.get(), borderRadius: press.get() * 18 }));
  const gone = useAnimatedStyle(() => (shut.get() > 0 ? { opacity: 1 - off.get(), height: height.get() * (1 - shut.get()) } : { opacity: 1 - off.get(), height: 'auto' }));

  return (
    <>
      <Animated.View style={[styles.clip, gone]}>
        <GestureDetector gesture={hold} touchAction="pan-y">
          <Animated.View ref={box} onLayout={(e) => setReal(e.nativeEvent.layout.width)} style={[raised, away && styles.away]} collapsable={false}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.glow, { boxShadow: `0 10px 34px ${shadow(0.7)}` }, lit]} />
            {children({
              menu: (e) => setOpen({ spot: { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY } }),
              tapped: (run) => run && (() => !held.get() && run()),
            })}
          </Animated.View>
        </GestureDetector>
      </Animated.View>
      {/* Fora da área de toque: o que se toca nele não abre o post. */}
      {open && signed && (
        <PostMenu
          {...open}
          target={target}
          uid={uid ?? ''}
          mine={mine}
          canDelete={canDelete}
          onLeave={() => setAway(false)}
          onClosed={() => setOpen(null)}
          onOpen={onOpen}
          onDelete={erase}
        />
      )}
      {over && <Over show={over} erase={erase} />}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  clip: { width: '100%' },
  away: { opacity: 0 },
  glow: { backgroundColor: colors.lifted, pointerEvents: 'none' },
}));
