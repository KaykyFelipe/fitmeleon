import { Platform, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { menuAt, menuLanded, menuWidth, wantMenu } from '@/components/menu/state';
import { drawerAt, staysOpen } from '@/lib/drawer';
import { useReduceMotion } from '@/lib/motion';
import { landOn, pageAt } from '@/lib/pager';
import { SHUT, TIME } from '@/theme';

/** Quanto o dedo anda para o lado até o gesto ser das páginas, e não da lista ou de um toque. */
const SLACK = 14;
/** No navegador, a lista toma para si qualquer movimento de 10 pontos: o gesto precisa chegar antes. */
const SIDE = Platform.OS === 'web' ? 8 : SLACK;

/** Páginas lado a lado que andam com o dedo. `onLand` diz em qual elas pararam. Com `menu`, na primeira, puxar para a direita abre o menu lateral. */
export function usePages(count: number, onLand: (index: number) => void, { menu: hasMenu = false } = {}) {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const side = menuWidth(width);
  /** 0 é a primeira página, 1 a segunda, 0,5 o meio do caminho. */
  const position = useSharedValue(0);
  const from = useSharedValue(0);
  /** O que o dedo já tinha andado quando o gesto começou: descontado, a página não dá um salto. */
  const slack = useSharedValue(0);
  /** De quem é o gesto. Só o primeiro passo diz para que lado o dedo foi. */
  const owner = useSharedValue<'pages' | 'menu' | null>(null);

  const gesture = Gesture.Pan()
    .activeOffsetX([-SIDE, SIDE])
    .failOffsetY([-SLACK, SLACK])
    .onStart((e) => {
      from.set(position.get());
      slack.set(e.translationX);
      owner.set(null);
    })
    .onUpdate((e) => {
      const dragged = e.translationX - slack.get();
      if (owner.get() === null && dragged !== 0) {
        const menu = hasMenu && from.get() < 0.01 && dragged > 0;
        owner.set(menu ? 'menu' : 'pages');
        if (menu) {
          position.set(0);
          scheduleOnRN(wantMenu);
        }
      }
      if (owner.get() === 'menu') menuAt.set(drawerAt(0, dragged, side));
      else position.set(pageAt(from.get(), dragged, width, count));
    })
    .onEnd((e, done) => {
      if (owner.get() === 'menu') {
        const open = staysOpen(menuAt.get(), done ? e.velocityX : 0);
        menuAt.set(reduce ? Number(open) : withSpring(Number(open), { ...SHUT, velocity: e.velocityX / side }));
        scheduleOnRN(menuLanded, open);
        return;
      }
      const to = landOn(from.get(), position.get(), done ? e.velocityX : 0, count);
      position.set(reduce ? to : withSpring(to, { ...SHUT, velocity: -e.velocityX / width }));
      scheduleOnRN(onLand, to);
    });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -position.get() * width }] }), [width]);

  return {
    gesture,
    position,
    slide,
    width,
    /** Vai até uma página sem o dedo. */
    go: (index: number, still = false) => position.set(still || reduce ? index : withTiming(index, { duration: TIME.swap, easing: Easing.out(Easing.cubic) })),
  };
}
