import { useEffect, useEffectEvent, useState } from 'react';
import { Platform, useWindowDimensions, type FlatList } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  cancelAnimation, Easing, scrollTo, useAnimatedProps, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay,
  withRepeat, withSpring, withTiming, type AnimatedRef, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { Post } from '@/feed/post';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { drawnBy, rubber, shiftOf, SLOT, TRIGGER } from '@/lib/pull';
import { TIME } from '@/theme';

/** A lista do iPhone já estica sozinha no topo. No Android ela é dura, e quem estica é o gesto. */
const ELASTIC = Platform.OS === 'ios';
/** A mesma curva com que a lista do iPhone volta: o vão se abre enquanto ela sobe, sem tranco. */
const SETTLE = { mass: 1, stiffness: 119, damping: 21.8 } as const;
/** Quanto o dedo desce até o gesto ser dele, e não um toque. */
const START = 8;
/** Com internet boa a resposta vem antes de dar para ver. */
const LEAST_MS = 1100;
/** Uma volta da luz pelo rosto. */
const LAP_MS = 1300;
/** O rosto pisca antes de o vão fechar. */
const WINK_MS = 340;

/** O que move o rosto. */
export type PullState = {
  /** Quanto do vão está à vista. Rolar a página sobe o rosto para trás do cabeçalho. */
  gap: SharedValue<number>;
  /** Quanto do desenho apareceu, de 0 a 1. */
  drawn: SharedValue<number>;
  pull: SharedValue<number>;
  /** 1 enquanto busca. */
  busy: SharedValue<number>;
  /** De 0 a 1 a cada volta da luz. */
  lap: SharedValue<number>;
  /** De 0 a 1 quando a busca termina. */
  done: SharedValue<number>;
};

type Options = {
  list: AnimatedRef<FlatList<Post>>;
  /** Responde falso quando não deu para buscar. */
  refresh: () => Promise<boolean>;
  onDone: (ok: boolean) => void;
  /** Cada passo da rolagem: onde ela está e até onde vai. */
  onScroll: (y: number, max: number) => void;
};

/** Puxar a lista no topo desenha o camaleão; soltar com ele inteiro busca de novo. */
export function usePull({ list, refresh, onDone, onScroll }: Options) {
  const reduce = useReduceMotion();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(0);
  const pull = useSharedValue(0);
  /** O dedo manda na lista. */
  const finger = useSharedValue(false);
  /** Onde o dedo estava quando a lista chegou ao topo. */
  const from = useSharedValue<number | null>(null);
  const hold = useSharedValue(0);
  const slot = useSharedValue(0);
  const lit = useSharedValue(0);
  const busy = useSharedValue(0);
  const lap = useSharedValue(0);
  const done = useSharedValue(0);
  /** Quantas buscas já houve. Cada uma começa quando o número chega ao app. */
  const count = useSharedValue(0);
  const [turn, setTurn] = useState(0);

  const close = () => {
    'worklet';
    busy.set(0);
    if (offset.get() <= 0) slot.set(0);
    done.set(withTiming(1, { duration: reduce ? 0 : WINK_MS, easing: Easing.linear }));
    hold.set(
      withDelay(
        reduce ? 0 : WINK_MS,
        withTiming(0, { duration: reduce ? 0 : TIME.swap, easing: Easing.bezier(0.4, 0, 0.2, 1) }, (finished) => {
          if (!finished) return;
          lit.set(0);
          done.set(0);
          cancelAnimation(lap);
          lap.set(0);
        }),
      ),
    );
  };
  const search = useEffectEvent(() => Promise.all([refresh().catch(() => false), new Promise((r) => setTimeout(r, LEAST_MS))]));
  const finish = useEffectEvent((ok: boolean) => {
    scheduleOnUI(close);
    onDone(ok);
  });
  useEffect(() => {
    if (!turn) return;
    let alive = true;
    void search().then(([ok]) => alive && finish(ok));
    return () => {
      alive = false;
    };
  }, [turn]);

  /** Abre o vão e começa a busca. `drawn` diz se o dedo já tinha terminado o desenho. */
  const open = (drawn: boolean) => {
    'worklet';
    if (busy.get() || hold.get() > 0) return;
    busy.set(1);
    done.set(0);
    slot.set(SLOT);
    lit.set(drawn || reduce ? 1 : withTiming(1, { duration: 480, easing: Easing.out(Easing.quad) }));
    hold.set(reduce ? SLOT : withSpring(SLOT, SETTLE));
    if (!reduce) lap.set(withDelay(drawn ? 0 : 360, withRepeat(withTiming(1, { duration: LAP_MS, easing: Easing.linear }), -1)));
    count.set(count.get() + 1);
    scheduleOnRN(setTurn, count.get());
  };
  const letGo = () => {
    'worklet';
    finger.set(false);
    if (pull.get() >= TRIGGER) open(true);
  };

  const scroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      if (ELASTIC) finger.set(true);
    },
    onScroll: (e) => {
      const y = e.contentOffset.y;
      offset.set(y);
      if (ELASTIC) pull.set(Math.max(0, -y));
      if (y <= 0 && !busy.get()) slot.set(0);
      scheduleOnRN(onScroll, y, e.contentSize.height - e.layoutMeasurement.height);
    },
    onEndDrag: () => {
      if (ELASTIC) letGo();
    },
  });

  const pan = Gesture.Pan()
    .activeOffsetY(START)
    .failOffsetX([-18, 18])
    // Num puxão rápido, o primeiro aviso já chega longe: com a lista no topo, a conta começa de onde o dedo pousou.
    .onBegin(() => from.set(offset.get() > 0.5 ? null : START))
    .onUpdate((e) => {
      if (!finger.get()) {
        if (offset.get() > 0.5) return from.set(null);
        if (from.get() === null) from.set(e.translationY);
        if (e.translationY <= (from.get() ?? 0)) return;
        finger.set(true);
      }
      // Daqui até soltar, a lista está travada e anda com o dedo: primeiro o vão fecha, depois ela rola, sem tranco na passagem.
      const far = e.translationY - (from.get() ?? 0);
      pull.set(rubber(far, height));
      if (far < 0 || offset.get() > 0) scrollTo(list, 0, Math.max(0, -far), false);
    })
    .onFinalize((_, ended) => {
      from.set(null);
      if (!finger.get()) return;
      // Interrompido pelo celular, o gesto não busca nada.
      if (ended) letGo();
      else finger.set(false);
      pull.set(withSpring(0, SETTLE));
    });
  const gesture = Gesture.Simultaneous(pan, Gesture.Native());

  // A vibração marca o ponto em que já dá para soltar.
  useAnimatedReaction(
    () => finger.get() && !busy.get() && pull.get() >= TRIGGER,
    (now, before) => {
      if (now && before === false) scheduleOnRN(haptic.select);
    },
  );

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: shiftOf(hold.get(), slot.get(), offset.get()) + (ELASTIC ? 0 : pull.get()) }] }));
  const lock = useAnimatedProps(() => ({ scrollEnabled: !finger.get() }));

  const gap = useDerivedValue(() => pull.get() + hold.get() - Math.max(0, offset.get()) * 2);
  const drawn = useDerivedValue(() => Math.max(lit.get(), drawnBy(pull.get())));
  const face: PullState = { gap, drawn, pull, busy, lap, done };
  return {
    face,
    scroll,
    style,
    /** Só no Android e no navegador. */
    gesture: ELASTIC ? null : gesture,
    lock: Platform.OS === 'android' ? lock : undefined,
    /** Sem o dedo, como ao tocar em Início. Fora do topo não faz nada e responde falso. */
    run: () => {
      if (offset.get() > 1) return false;
      scheduleOnUI(open, false);
      return true;
    },
  };
}
