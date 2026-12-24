import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { frameOf, Holdable } from '@/components/hold/holdable';
import type { Done, Opened } from '@/components/hold/menu';
import type { IconName } from '@/components/onboarding/controls';
import { earLeft, Folder } from '@/components/neon';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { isDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { GLIDE, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { savePlanOrder } from '@/workouts/plan-store';
import { planMeta, reordered, type Plan } from '@/workouts/plans';
import { launch } from './launch';
import { PlanMenu, savePlanChange } from './plan-menu';

/** Quanto de cada pasta de trás aparece. */
const STEP = 50;
const FRONT = 142;
const BACK = 110;
const PLAY = 48;
/**
 * Lugar da orelha. Ela aparece por cima da pasta de trás, bem na linha do nome: por isso só a última da pilha, que não tem ninguém atrás, usa a esquerda.
 */
const sideAt = (depth: number, pile: number) => (depth % 2 === 1 ? 1 : depth >= 2 && depth === pile - 1 ? 0 : 2);
/** As outras começam a cair, e a tela da ficha já abre com a escolhida no mesmo lugar. */
const LEAVE_MS = 130;

/** O que o botão da pasta da frente faz. A de corrida é um roteiro: só abre a ficha. */
const ACTION: Record<WorkoutModality, { icon: IconName; label: string }> = {
  gym: { icon: 'play', label: 'Iniciar' },
  crossfit: { icon: 'check-bold', label: 'Registrar' },
  home: { icon: 'check-bold', label: 'Registrar' },
  run: { icon: 'arrow-right', label: 'Abrir' },
};

/** Onde a pasta está na mão, enquanto a pessoa arruma a pilha. */
type Hand = { id: string; from: number; to: number };

type ItemProps = {
  plan: Plan;
  /** Lugar de cima para baixo, com zero lá atrás. */
  slot: number;
  pile: number;
  meta: string;
  width: number;
  picked: string | null;
  /** Está na mão. `from` é o lugar de onde saiu. */
  from: number | null;
  drag: SharedValue<number>;
  sorting: boolean;
  canSort: boolean;
  onOpen: () => void;
  onPlay: () => void;
  onGrab: () => void;
  onMove: (slot: number) => void;
  onRelease: (done: boolean) => void;
  menu: (opened: Opened, done: Done) => ReactNode;
};

const clamp = (n: number, max: number) => {
  'worklet';
  return Math.min(max, Math.max(0, n));
};

function Item({ plan, slot, pile, meta, width, picked, from, drag, sorting, canSort, onOpen, onPlay, onGrab, onMove, onRelease, menu }: ItemProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [first] = useState(slot);
  const enter = useSharedValue(reduce ? 1 : 0);
  const leave = useSharedValue(0);
  const top = useSharedValue(slot * STEP);
  const up = useSharedValue(0);
  const sort = useSharedValue(0);
  const mine = picked === plan.id;
  const held = from !== null;
  useEffect(() => {
    if (!reduce) enter.set(withDelay(first * 70, withSpring(1, GLIDE)));
  }, [enter, first, reduce]);
  useEffect(() => {
    if (picked === null || reduce) leave.set(picked === null && !reduce ? withSpring(0, GLIDE) : 0);
    // A escolhida continua na tela da ficha: aqui ela só espera a outra aparecer por cima.
    else if (mine) leave.set(withDelay(LEAVE_MS + 40, withTiming(1, { duration: 160 })));
    else leave.set(withDelay(slot * 18, withTiming(1, { duration: 240, easing: Easing.in(Easing.quad) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leave, mine, picked, reduce]);
  // Quem não está na mão corre para o lugar dela; quem foi solto, também.
  useEffect(() => {
    if (held) return;
    top.set(reduce ? slot * STEP : withSpring(slot * STEP, GLIDE));
  }, [held, reduce, slot, top]);
  useEffect(() => {
    up.set(withTiming(held ? 1 : 0, { duration: TIME.fade }));
  }, [held, up]);
  useEffect(() => {
    sort.set(withTiming(sorting ? 1 : 0, { duration: TIME.fade }));
  }, [sort, sorting]);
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

  const tilt = first % 2 ? 9 : -9;
  const place = useAnimatedStyle(() => {
    const [e, l] = [1 - enter.get(), leave.get()];
    const y = top.get() + e * 380;
    if (mine) return { opacity: 1 - l, transform: [{ translateY: y }, { rotate: '0deg' }, { scale: 1 }] };
    return {
      opacity: 1 - Math.max(0, l),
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

  const depth = pile - 1 - slot;
  const front = depth === 0;
  const height = front ? FRONT : BACK;
  const { color } = modalities[plan.modality];
  const { icon, label } = ACTION[plan.modality];
  const side = sideAt(depth, pile);
  const folder = (
    <Folder name={plan.name} meta={meta} modality={plan.modality} width={width} height={height} depth={depth} side={side} gap={front ? PLAY + 12 : width - 12 - earLeft(sideAt(depth - 1, pile), width)} />
  );
  return (
    <Animated.View style={[styles.item, { zIndex: held ? pile + 1 : slot }, place]} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}>
      <GestureDetector gesture={pan} touchAction={sorting ? 'none' : 'pan-y'}>
        <View collapsable={false}>
          <Holdable
            loose
            enabled={!sorting && picked === null}
            preview={(w) => <Folder name={plan.name} meta={meta} modality={plan.modality} width={w} height={FRONT} side={side} />}
            carry={canSort ? { drag, onGrab, onRelease } : undefined}
            menu={menu}>
            {(row) => (
              <Tap
                onPress={row.tapped(sorting ? undefined : onOpen)}
                accessibilityHint={sorting ? 'Arraste para mudar de lugar' : 'Segure para ver as opções'}
                accessibilityLabel={`Ficha ${plan.name}. ${front ? 'Próxima da vez. ' : ''}${modalityLabel(plan.modality)}. ${meta}`}>
                {folder}
              </Tap>
            )}
          </Holdable>
          {/* O risco de arrastar, na faixa que cada pasta mostra. */}
          <Animated.View style={[styles.grip, depth > 0 && sideAt(depth - 1, pile) === 2 && styles.clear, grip]}>
            <MaterialCommunityIcons name="drag-horizontal-variant" size={26} color={front ? colors.onColor : colors.text} />
          </Animated.View>
          {front && (
            // A posição fica por fora: dentro do Tap, a área de toque teria altura zero.
            <Animated.View style={[styles.corner, { pointerEvents: sorting ? 'none' : 'auto' }, play]}>
              <Tap style={styles.play} onPress={onPlay} accessibilityLabel={`${label} ${plan.name}`}>
                <MaterialCommunityIcons name={icon} size={icon === 'play' ? 27 : 23} color={color} style={icon === 'play' && styles.nudge} />
              </Tap>
            </Animated.View>
          )}
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

type Props = {
  /** Na ordem do rodízio: a primeira é a próxima da vez, e fica na frente. */
  plans: Plan[];
  history: Activity[];
  now: Date;
  width: number;
  uid: string | undefined;
  /** Arrumando a pilha: as pastas andam com o dedo, e tocar nelas não abre. */
  sorting: boolean;
  onSorting: (on: boolean) => void;
  onOpen: (plan: Plan) => void;
  onPlay: (plan: Plan) => void;
};

/** As fichas em uma pilha de pastas, com a próxima da vez na frente. Segurar abre as opções; segurar e arrastar muda a ordem. */
export function FolderStack({ plans, history, now, width, uid, sorting, onSorting, onOpen, onPlay }: Props) {
  const reduce = useReduceMotion();
  const [picked, setPicked] = useState<string | null>(null);
  /** A ordem que a pessoa acabou de dar, enquanto ela não volta do banco. */
  const [wanted, setWanted] = useState<string[] | null>(null);
  const [hand, setHand] = useState<Hand | null>(null);
  const drag = useSharedValue(0);
  const area = useRef<ComponentRef<typeof View>>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Ao voltar da ficha, as pastas sobem de novo.
  useFocusEffect(
    useCallback(() => {
      setPicked(null);
      return () => clearTimeout(timer.current);
    }, []),
  );

  const same = wanted?.length === plans.length && plans.every((p) => wanted.includes(p.id));
  const turn = wanted && same ? wanted.map((id) => plans.find((p) => p.id === id)!) : plans;
  /** De trás para a frente. */
  const pile = [...turn].reverse();
  const slotOf = (id: string) => {
    const own = pile.findIndex((p) => p.id === id);
    if (!hand) return own;
    if (id === hand.id) return hand.to;
    const rest = own > hand.from ? own - 1 : own;
    return rest >= hand.to ? rest + 1 : rest;
  };

  const open = async (plan: Plan) => {
    if (picked) return;
    if (reduce) return onOpen(plan);
    const frame = await frameOf(area.current);
    if (frame) launch(plan.id, { ...frame, y: frame.y + slotOf(plan.id) * STEP, height: FRONT });
    setPicked(plan.id);
    timer.current = setTimeout(() => onOpen(plan), LEAVE_MS);
  };

  /** `next` já vem com a próxima da vez primeiro. */
  const arrange = async (next: Plan[]) => {
    const ids = next.map((p) => p.id);
    if (ids.join() === turn.map((p) => p.id).join()) return;
    setWanted(ids);
    haptic.success();
    if (isDemo() || !uid) return;
    await savePlanChange(() => savePlanOrder(uid, reordered(next, Date.now())));
    setWanted(null);
  };
  const release = (done: boolean) => {
    if (!hand) return;
    // O celular interrompeu o gesto: nada muda de lugar.
    if (!done) return setHand(null);
    const moved = pile.filter((p) => p.id !== hand.id);
    moved.splice(hand.to, 0, pile[hand.from]);
    setHand(null);
    void arrange(moved.reverse());
  };

  return (
    <View ref={area} style={{ height: (pile.length - 1) * STEP + FRONT }} collapsable={false}>
      {plans.map((plan) => {
        const slot = slotOf(plan.id);
        const own = pile.findIndex((p) => p.id === plan.id);
        return (
          <Item
            key={plan.id} plan={plan} slot={slot} pile={pile.length} meta={planMeta(plan, history, now)} width={width} picked={picked}
            from={hand?.id === plan.id ? hand.from : null} drag={drag} sorting={sorting} canSort={pile.length > 1}
            onOpen={() => open(plan)} onPlay={() => (plan.modality === 'run' ? open(plan) : onPlay(plan))}
            onGrab={() => {
              haptic.select();
              setHand({ id: plan.id, from: own, to: own });
            }}
            onMove={(to) => {
              if (hand && hand.to !== to) haptic.select();
              setHand((h) => h && { ...h, to });
            }}
            onRelease={release}
            menu={(opened, done) => (
              <PlanMenu
                {...opened} {...done} plan={plan} all={plans} uid={uid} onOpen={() => open(plan)} onSort={() => onSorting(true)}
                onNext={turn[0].id === plan.id ? undefined : () => void arrange([plan, ...turn.filter((p) => p.id !== plan.id)])}
              />
            )}
          />
        );
      })}
    </View>
  );
}

/** Lugar da primeira ficha, para quem ainda não tem nenhuma. */
export function FirstFolder({ modality, width, onCreate }: { modality: WorkoutModality; width: number; onCreate: () => void }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  return (
    <Tap onPress={onCreate} accessibilityLabel="Criar a primeira ficha">
      <Folder name="Sua primeira ficha" meta="Você escolhe o nome e o treino" modality={modality} width={width} height={FRONT} ghost gap={PLAY + 12} />
      <View style={[styles.corner, styles.play, { backgroundColor: modalities[modality].color }]}>
        <MaterialCommunityIcons name="plus" size={28} color={colors.onColor} />
      </View>
    </Tap>
  );
}

const useStyles = themed(({ colors }) => ({
  item: { position: 'absolute', left: 0, right: 0 },
  /** Na faixa que aparece de cada pasta. */
  grip: { position: 'absolute', right: 18, top: 38, pointerEvents: 'none' },
  /** Longe da orelha da pasta da frente. */
  clear: { right: 126 },
  corner: { position: 'absolute', right: 18, bottom: 142 - 35 - 29 - PLAY },
  play: { width: PLAY, height: PLAY, borderRadius: PLAY / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  nudge: { marginLeft: 2 },
}));
