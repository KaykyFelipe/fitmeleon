import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Holdable } from '@/components/hold/holdable';
import type { Done, Opened } from '@/components/hold/menu';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, GLIDE, SHUT, themed, TIME, useTheme } from '@/theme';

/** Quanto de cada pasta de trás aparece: o nome inteiro, com a contagem ao lado, antes da orelha da pasta da frente. */
export const STEP = 56;
export const FRONT = 142;
const BACK = 110;
/** Com a aberta no meio: quanto ela passa por baixo da seguinte, e a altura da última, que só mostra o nome. */
const UNDER = 24;
const TUCK = 14;
const LOW = 70;
/** O lugar de cada pasta. `slot` conta de cima para baixo, e `open` é a que aparece inteira. A altura da pilha é a mesma com qualquer uma aberta. */
export function placeOf(slot: number, open: number, pile: number, tall: number) {
  const depth = Math.abs(open - slot);
  // Só a de cima, que não tem ninguém atrás, usa a orelha da esquerda, onde fica o nome da anterior. Embaixo da aberta, todas no meio: à direita fica a hora.
  const side: 0 | 1 | 2 = slot > open || depth % 2 === 1 ? 1 : depth >= 2 && slot === 0 ? 0 : 2;
  const last = slot === pile - 1;
  return { depth, side, y: slot * STEP + (slot > open ? tall - TUCK - STEP : 0), height: depth === 0 ? tall + (last ? 0 : UNDER) : last ? LOW : BACK };
}
/** As outras começam a cair, e a ficha já abre por cima da escolhida. */
const LEAVE_MS = 130;
/** A que foi concluída desce, some e reaparece lá atrás. */
const DROP_MS = 260;

/** Largura do botão que aparece ao lado e o vão até a pasta que se afastou. */
const BIN = 84;
const ROOM = BIN + 8;
/** Com que pressa o dedo sai para a pasta abrir ou fechar sozinha, mesmo sem chegar à metade. */
const FLICK = 500;

/** Onde a pasta está na mão, enquanto a pessoa arruma a pilha. */
type Hand = { id: string; from: number; to: number };

/** Como a pasta deve se desenhar no lugar em que está. */
export type Look = { width: number; height: number; /** 0 é a da frente. */ depth: number; side: 0 | 1 | 2; /** Espaço livre à direita do texto. */ gap: number };
/** Uma pasta da pilha: o que a aba tem de próprio. */
export type Card = {
  id: string;
  /** "Ficha A", "Almoço". Vai nos nomes dos botões. */
  name: string;
  /** O que o leitor de tela diz da pasta. */
  label: string;
  face: (look: Look) => ReactNode;
  /** A cor do risco de arrastar, na pasta da frente. */
  ink: string;
  /** Concluída: quando passa a ser, a pasta desce e volta por trás das outras. */
  done?: boolean;
  /** O botão da pasta da frente. `open` abre a ficha como um toque nela. */
  button: (open: () => void) => ReactNode;
  menu: (opened: Opened, done: Done, open: () => void) => ReactNode;
  /** O que as pastas de trás, sem botão, mostram ao deslizar para a direita. */
  quick?: Quick;
};
type Quick = { label: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name']; onPress: () => void };
/** Para que lado a pasta se afastou: -1 mostra Excluir, à direita; 1 mostra a ação rápida, à esquerda. */
type Way = -1 | 0 | 1;

type ItemProps = {
  card: Card;
  /** Lugar de cima para baixo, com zero lá atrás. */
  slot: number;
  /** O lugar da que aparece inteira. */
  at: number;
  pile: number;
  width: number;
  /** Altura da pasta da frente. */
  tall: number;
  /** O botão fica embaixo do nome, e não no canto direito. */
  buttonLeft: boolean;
  picked: string | null;
  /** Entra subindo. Senão, já aparece no lugar. */
  enters: boolean;
  /** Ao abrir uma pasta as outras caem, e ao voltar sobem de novo. Sem isto, ficam todas no lugar. */
  rises: boolean;
  /** O que a pilha mostra. Quando muda, as pastas trocam de lugar sem animação. */
  scene: string;
  /** Está na mão. `from` é o lugar de onde saiu. */
  from: number | null;
  drag: SharedValue<number>;
  sorting: boolean;
  canSort: boolean;
  swiped: Way;
  onSwiped: (way: Way) => void;
  onErase: () => void;
  onOpen: () => void;
  onGrab: () => void;
  onMove: (slot: number) => void;
  onRelease: (done: boolean) => void;
  menu: (opened: Opened, done: Done) => ReactNode;
};

const clamp = (n: number, max: number) => {
  'worklet';
  return Math.min(max, Math.max(0, n));
};

/** O botão que aparece ao lado quando a pasta se afasta. Fica por cima da pilha, para a orelha da pasta da frente não cobrir. */
type SideProps = { way: -1 | 1; label: string; icon: Quick['icon']; name: string; top: SharedValue<number>; slide: SharedValue<number>; front: boolean; tall: number; layer: number; on: boolean; onPress: () => void };
function Side({ way, label, icon, name, top, slide, front, tall, layer, on, onPress }: SideProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const place = useAnimatedStyle(() => {
    const k = Math.min(1, (way * slide.get()) / ROOM);
    // Indo embora de vez, a pasta leva o botão junto.
    const gone = Math.max(0, Math.min(1, (way * slide.get()) / ROOM - 1.5));
    return { opacity: Math.max(0, Math.min(1, k * 1.6)) * (1 - gone), transform: [{ translateY: top.get() }, { translateX: way * (k - 1) * 28 }, { scale: 0.8 + 0.2 * k }] };
  });
  return (
    <Animated.View style={[styles.bin, way < 0 ? styles.binRight : styles.binLeft, front ? { height: tall - 28 } : styles.binLow, { zIndex: layer, pointerEvents: on ? 'auto' : 'none' }, place]} aria-hidden={!on}>
      <Tap style={[styles.binButton, way < 0 ? styles.binErase : styles.binQuick, front ? { height: tall - 28 } : styles.binLow]} onPress={onPress} accessibilityLabel={`${label}: ${name}`}>
        <MaterialCommunityIcons name={icon} size={front ? 26 : 21} color={way < 0 ? colors.onColor : '#ff9d2e'} />
        <Text style={[styles.binText, way > 0 && styles.quickText]} maxFontSizeMultiplier={1.1}>
          {label}
        </Text>
      </Tap>
    </Animated.View>
  );
}

function Item({ card, slot, at, pile, width, tall, buttonLeft, picked, enters, rises, scene, from, drag, sorting, canSort, swiped, onSwiped, onErase, onOpen, onGrab, onMove, onRelease, menu }: ItemProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [first] = useState(slot);
  const [late] = useState(enters && !reduce);
  const enter = useSharedValue(late ? 0 : 1);
  const leave = useSharedValue(0);
  const { depth, side, y: home, height } = placeOf(slot, at, pile, tall);
  const top = useSharedValue(home);
  const seen = useSharedValue(1);
  const before = useRef({ slot, scene, done: card.done });
  const up = useSharedValue(0);
  const sort = useSharedValue(0);
  /** Quanto a pasta foi puxada para a esquerda. */
  const slide = useSharedValue(0);
  const grabbed = useSharedValue(0);
  const dragged = useSharedValue(false);
  const mine = picked === card.id;
  const held = from !== null;
  useEffect(() => {
    if (late) enter.set(withDelay(first * 70, withSpring(1, GLIDE)));
  }, [enter, first, late]);
  useEffect(() => {
    // Paradas: se caíssem, quem volta puxando a tela para o lado veria a pilha vazia até soltar o dedo.
    if (reduce || !rises) leave.set(0);
    else if (picked === null) leave.set(withSpring(0, GLIDE));
    // A escolhida fica no lugar até a ficha aparecer por cima.
    else if (mine) leave.set(withDelay(LEAVE_MS + 40, withTiming(1, { duration: 160 })));
    else leave.set(withDelay(slot * 18, withTiming(1, { duration: 240, easing: Easing.in(Easing.quad) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leave, mine, picked, reduce, rises]);
  // Quem não está na mão corre para o lugar dela; quem foi solto, também.
  useEffect(() => {
    if (held) return;
    const was = before.current;
    before.current = { slot, scene, done: card.done };
    if (reduce || was.scene !== scene) return top.set(home);
    if (was.slot === slot || !card.done || was.done) return top.set(withSpring(home, GLIDE));
    top.set(withSequence(withTiming(was.slot * STEP + 170, { duration: DROP_MS, easing: Easing.in(Easing.quad) }), withTiming(home - 40, { duration: 1 }), withSpring(home, GLIDE)));
    seen.set(withSequence(withDelay(DROP_MS / 2, withTiming(0, { duration: DROP_MS / 2 })), withDelay(20, withTiming(1, { duration: TIME.fade }))));
  }, [card.done, held, home, reduce, scene, seen, slot, top]);
  useEffect(() => {
    up.set(withTiming(held ? 1 : 0, { duration: TIME.fade }));
  }, [held, up]);
  useEffect(() => {
    sort.set(withTiming(sorting ? 1 : 0, { duration: TIME.fade }));
  }, [sort, sorting]);
  useEffect(() => {
    slide.set(withSpring(swiped * ROOM, SHUT));
  }, [slide, swiped]);
  useAnimatedReaction(
    () => (from === null ? null : from * STEP + drag.get()),
    (y, before) => {
      if (y === null) return;
      // Presa à pilha: passando da ponta, ela cede só um pouco.
      const last = (pile - 1) * STEP;
      top.set(y < 0 ? y * 0.25 : y > last ? last + (y - last) * 0.25 : y);
      const to = clamp(Math.round(y / STEP), pile - 1);
      if (before === null || to !== clamp(Math.round(before / STEP), pile - 1)) scheduleOnRN(onMove, to);
    },
    [from, onMove, pile],
  );

  const quick = slot !== at ? card.quick : undefined;
  const right = quick ? ROOM : 0;
  const tilt = first % 2 ? 9 : -9;
  const place = useAnimatedStyle(() => {
    const [e, l] = [1 - enter.get(), leave.get()];
    const y = top.get() + e * 380;
    if (mine) return { opacity: 1 - l, transform: [{ translateY: y }, { rotate: '0deg' }, { scale: 1 }] };
    return {
      opacity: seen.get() * (1 - Math.max(0, l)),
      transform: [{ translateY: y + l * 300 }, { rotate: `${e * tilt + l * [3, -4, 4][first % 3] - up.get() * 1.2}deg` }, { scale: 1 + up.get() * 0.03 - sort.get() * 0.02 }],
    };
  });
  const play = useAnimatedStyle(() => ({ opacity: 1 - sort.get(), transform: [{ scale: 1 - sort.get() * 0.4 }] }));
  const grip = useAnimatedStyle(() => ({ opacity: sort.get() }));

  // Arrumando, a pasta vai junto com o dedo na hora, sem precisar segurar.
  const pan = Gesture.Pan()
    .enabled(sorting)
    .activeOffsetY([-3, 3])
    .onStart(() => {
      drag.set(0);
      scheduleOnRN(onGrab);
    })
    .onUpdate((e) => drag.set(e.translationY))
    .onFinalize((_, done) => {
      scheduleOnRN(onRelease, done);
    });

  const away = useAnimatedStyle(() => ({ transform: [{ translateX: slide.get() }] }));
  const settle = () => setTimeout(() => dragged.set(false), 60);
  // A da frente, onde há ação rápida nas outras, só não sai do lugar: o gesto não pode valer como toque.
  // Sem ação rápida, só puxar para a esquerda é com ela: para a direita, o gesto é da tela, que volta para os tipos de treino.
  const swipe = Gesture.Pan()
    .enabled(!sorting && picked === null)
    .activeOffsetX(swiped || card.quick ? [-10, 10] : -10)
    .failOffsetY([-14, 14])
    .onStart(() => {
      grabbed.set(slide.get());
      dragged.set(true);
    })
    .onUpdate((e) => {
      const x = grabbed.get() + e.translationX;
      // Passando do botão, ela cede só um pouco. Sem nada daquele lado, não passa do lugar.
      slide.set(x < -ROOM ? -ROOM + (x + ROOM) * 0.2 : x <= right ? x : right && right + (x - right) * 0.2);
    })
    .onEnd((e) => {
      const [x, was, v] = [slide.get(), grabbed.get(), e.velocityX];
      // Um gesto rápido fecha a que estava aberta do outro lado, sem abrir o botão oposto.
      const to: Way = Math.abs(v) > FLICK ? (v < 0 ? (was > 0 ? 0 : -1) : was < 0 || !right ? 0 : 1) : x < -ROOM / 2 ? -1 : right && x > ROOM / 2 ? 1 : 0;
      slide.set(withSpring(to * ROOM, { ...SHUT, velocity: v }));
      if (to !== swiped) scheduleOnRN(onSwiped, to);
    })
    .onFinalize((_, done) => {
      if (!done) slide.set(withSpring(swiped * ROOM, SHUT));
      scheduleOnRN(settle);
    });
  const act = () => {
    onSwiped(0);
    quick?.onPress();
  };
  const erase = () => {
    if (!reduce) slide.set(withTiming(-width - 40, { duration: 240, easing: Easing.in(Easing.quad) }));
    setTimeout(onErase, reduce ? 0 : 160);
  };
  /** Com o botão à mostra, o toque na pasta só a devolve ao lugar. */
  const tapped = () => {
    if (dragged.get()) return;
    if (swiped) onSwiped(0);
    else onOpen();
  };

  const front = depth === 0;
  const beside = { name: card.name, top, slide, front, tall, layer: pile + 2 };
  return (
    <>
      <Animated.View style={[styles.item, { zIndex: held ? pile + 1 : slot }, place]} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}>
        <GestureDetector gesture={Gesture.Race(pan, swipe)} touchAction={sorting ? 'none' : 'pan-y'}>
          <Animated.View style={away} collapsable={false}>
            <Holdable
              loose
              enabled={!sorting && !swiped && picked === null}
              preview={(w) => card.face({ width: w, height: tall, depth: 0, side, gap: 0 })}
              carry={canSort ? { drag, onGrab, onRelease } : undefined}
              menu={menu}>
              {(row) => (
                <Tap
                  onPress={row.tapped(sorting ? undefined : tapped)}
                  accessibilityActions={[{ name: 'delete', label: `Excluir: ${card.name}` }, ...(quick ? [{ name: 'quick', label: `${quick.label}: ${card.name}` }] : [])]}
                  onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'quick' ? act() : erase())}
                  accessibilityHint={sorting ? 'Arraste para mudar de lugar' : 'Segure para ver as opções. Deslize para a esquerda para excluir'}
                  accessibilityLabel={card.label}>
                  {card.face({ width, height, depth, side, gap: front ? (buttonLeft ? 0 : 62) : sorting ? 34 : 0 })}
                </Tap>
              )}
            </Holdable>
            {/* O risco de arrastar, na faixa que cada pasta mostra. */}
            <Animated.View style={[styles.grip, grip]}>
              <MaterialCommunityIcons name="drag-horizontal-variant" size={26} color={front ? card.ink : colors.text} />
            </Animated.View>
            {front && (
              // A posição fica por fora: dentro do Tap, a área de toque teria altura zero.
              <Animated.View style={[buttonLeft ? [styles.under, { bottom: 15 + height - tall }] : styles.corner, { pointerEvents: sorting ? 'none' : 'auto' }, play]}>{card.button(onOpen)}</Animated.View>
            )}
          </Animated.View>
        </GestureDetector>
      </Animated.View>
      {!sorting && picked === null && <Side way={-1} label="Excluir" icon="trash-can-outline" {...beside} on={swiped < 0} onPress={erase} />}
      {!sorting && picked === null && quick && <Side way={1} label={quick.label} icon={quick.icon} {...beside} on={swiped > 0} onPress={act} />}
    </>
  );
}

type Props = {
  /** De cima para baixo. */
  cards: Card[];
  /** A que aparece inteira. Sem ela, é a última, na frente de todas. */
  open?: string;
  width: number;
  /** Arrumando a pilha: as pastas andam com o dedo, e tocar nelas não abre. */
  sorting?: boolean;
  /** A pasta afastada, com um botão à mostra. Uma de cada vez; a tela a fecha quando rola. */
  swiped: string | null;
  onSwiped: (id: string | null) => void;
  onOpen: (id: string) => void;
  onErase: (id: string) => void;
  /** A ordem nova, de trás para a frente. Sem isto, as pastas não trocam de lugar. */
  onArrange?: (ids: string[]) => void;
  tall?: number;
  buttonLeft?: boolean;
  enters?: boolean;
  rises?: boolean;
  scene?: string;
};

/** Uma pilha de pastas. Segurar abre as opções; segurar e arrastar muda a ordem; puxar para a esquerda mostra o botão de excluir, e para a direita, a ação rápida. */
export function Pile({ cards, open: shown, width, sorting = false, swiped, onSwiped, onOpen, onErase, onArrange, tall = FRONT, buttonLeft = false, enters = true, rises = true, scene = '' }: Props) {
  const reduce = useReduceMotion();
  const [picked, setPicked] = useState<string | null>(null);
  const [hand, setHand] = useState<Hand | null>(null);
  const [way, setWay] = useState<Way>(0);
  const drag = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useFocusEffect(
    useCallback(() => {
      setPicked(null);
      return () => {
        clearTimeout(timer.current);
        onSwiped(null);
      };
    }, [onSwiped]),
  );

  const slotOf = (id: string) => {
    const own = cards.findIndex((c) => c.id === id);
    if (!hand) return own;
    if (id === hand.id) return hand.to;
    const rest = own > hand.from ? own - 1 : own;
    return rest >= hand.to ? rest + 1 : rest;
  };
  const open = (id: string) => {
    if (picked) return;
    if (reduce) return onOpen(id);
    setPicked(id);
    if (!rises) return onOpen(id);
    timer.current = setTimeout(() => onOpen(id), LEAVE_MS);
  };
  const release = (done: boolean) => {
    if (!hand) return;
    setHand(null);
    // O celular interrompeu o gesto: nada muda de lugar.
    if (!done || hand.from === hand.to) return;
    const moved = cards.map((c) => c.id).filter((id) => id !== hand.id);
    moved.splice(hand.to, 0, hand.id);
    onArrange?.(moved);
  };
  // Sempre na mesma ordem na árvore: trocar de lugar só anima, sem montar de novo.
  const found = cards.findIndex((c) => c.id === shown);
  const at = found < 0 ? cards.length - 1 : found;
  const fixed = [...cards].sort((a, b) => (a.id < b.id ? -1 : 1));

  return (
    <View style={{ height: (cards.length - 1) * STEP + tall }}>
      {fixed.map((card) => {
        const own = cards.indexOf(card);
        return (
          <Item
            key={card.id} card={card} slot={slotOf(card.id)} at={at} pile={cards.length} width={width} tall={tall} buttonLeft={buttonLeft} picked={picked} enters={enters} rises={rises} scene={scene}
            from={hand?.id === card.id ? hand.from : null} drag={drag} sorting={sorting} canSort={onArrange !== undefined && cards.length > 1}
            swiped={swiped !== card.id ? 0 : way} onSwiped={(to) => {
              setWay(to);
              onSwiped(to ? card.id : null);
            }} onErase={() => onErase(card.id)} onOpen={() => open(card.id)}
            onGrab={() => {
              haptic.select();
              setHand({ id: card.id, from: own, to: own });
            }}
            onMove={(to) => {
              if (hand && hand.to !== to) haptic.select();
              setHand((h) => h && { ...h, to });
            }}
            onRelease={release}
            menu={(opened, done) => card.menu(opened, done, () => open(card.id))}
          />
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  item: { position: 'absolute', left: 0, right: 0 },
  /** Na faixa que aparece de cada pasta. */
  grip: { position: 'absolute', right: 18, top: 35, pointerEvents: 'none' },
  corner: { position: 'absolute', right: 18, top: 63 },
  under: { position: 'absolute', left: 18 },
  /** Do lado de fora da pasta que se afastou, na altura da faixa que aparece dela. */
  bin: { position: 'absolute', top: 24, width: BIN },
  binRight: { right: 0 },
  binLeft: { left: 0 },
  binLow: { height: 48 },
  binButton: { width: BIN, borderRadius: 18, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: 1 },
  binErase: { backgroundColor: colors.danger },
  /** Igual ao botão da pasta da frente. O contorno o separa do fundo preto no modo escuro. */
  binQuick: { backgroundColor: '#0b0c0d', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.24)' },
  quickText: { color: '#ffffff' },
  binText: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 16, color: colors.onColor },
}));
