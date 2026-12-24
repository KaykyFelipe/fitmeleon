import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import type { IconName } from '@/components/onboarding/controls';
import { earLeft, Folder } from '@/components/neon';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { GLIDE, themed, useTheme, type WorkoutModality } from '@/theme';
import { planMeta, type Plan } from '@/workouts/plans';

/** Quanto de cada pasta de trás aparece. */
const STEP = 50;
const FRONT = 142;
const BACK = 110;
const PLAY = 48;
/**
 * Lugar da orelha. Ela aparece por cima da pasta de trás, bem na linha do nome: por isso só a última da pilha, que não tem ninguém atrás, usa a esquerda.
 */
const sideAt = (depth: number, pile: number) => (depth % 2 === 1 ? 1 : depth >= 2 && depth === pile - 1 ? 0 : 2);
/** A escolhida sobe, as outras caem, e só então a tela da ficha abre. */
const LEAVE_MS = 330;

/** O que o botão da pasta da frente faz. A de corrida é um roteiro: só abre a ficha. */
const ACTION: Record<WorkoutModality, { icon: IconName; label: string }> = {
  gym: { icon: 'play', label: 'Iniciar' },
  crossfit: { icon: 'check-bold', label: 'Registrar' },
  home: { icon: 'check-bold', label: 'Registrar' },
  run: { icon: 'arrow-right', label: 'Abrir' },
};

type ItemProps = { plan: Plan; depth: number; pile: number; order: number; meta: string; width: number; picked: string | null; onOpen: () => void; onPlay: () => void; onHold?: () => void };

function Item({ plan, depth, pile, order, meta, width, picked, onOpen, onPlay, onHold }: ItemProps) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const enter = useSharedValue(reduce ? 1 : 0);
  const leave = useSharedValue(0);
  const mine = picked === plan.id;
  useEffect(() => {
    if (!reduce) enter.set(withDelay(order * 70, withSpring(1, GLIDE)));
  }, [enter, order, reduce]);
  useEffect(() => {
    if (picked === null || reduce) leave.set(picked === null && !reduce ? withSpring(0, GLIDE) : 0);
    else if (mine) leave.set(withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }));
    else leave.set(withDelay(order * 40, withTiming(1, { duration: LEAVE_MS, easing: Easing.in(Easing.quad) })));
  }, [leave, mine, order, picked, reduce]);

  const tilt = order % 2 ? 9 : -9;
  const place = useAnimatedStyle(() => {
    const [e, l] = [1 - enter.get(), leave.get()];
    if (mine) return { transform: [{ translateY: -22 * l }, { scale: 1 + 0.03 * l }] };
    return { opacity: 1 - Math.max(0, l) * 0.9, transform: [{ translateY: e * 380 + l * 520 }, { rotate: `${e * tilt + l * [6, -7, 8][order % 3]}deg` }] };
  });

  const front = depth === 0;
  const height = front ? FRONT : BACK;
  const { color } = modalities[plan.modality];
  const { icon, label } = ACTION[plan.modality];
  return (
    <Animated.View style={[styles.item, { top: order * STEP }, place]}>
      <Tap onPress={onOpen} onLongPress={onHold} accessibilityHint={onHold && 'Segure para ver a evolução'} accessibilityLabel={`Ficha ${plan.name}. ${front ? 'Próxima da vez. ' : ''}${modalityLabel(plan.modality)}. ${meta}`}>
        <Folder name={plan.name} meta={meta} modality={plan.modality} width={width} height={height} depth={depth} side={sideAt(depth, pile)} gap={front ? PLAY + 12 : width - 12 - earLeft(sideAt(depth - 1, pile), width)} />
      </Tap>
      {front && (
        // A posição fica por fora: dentro do Tap, a área de toque teria altura zero.
        <View style={styles.corner}>
          <Tap style={styles.play} onPress={onPlay} accessibilityLabel={`${label} ${plan.name}`}>
            <MaterialCommunityIcons name={icon} size={icon === 'play' ? 27 : 23} color={color} style={icon === 'play' && styles.nudge} />
          </Tap>
        </View>
      )}
    </Animated.View>
  );
}

type Props = {
  /** Na ordem do rodízio: a primeira é a próxima da vez, e fica na frente. */
  plans: Plan[];
  history: Activity[];
  now: Date;
  width: number;
  onOpen: (plan: Plan) => void;
  onPlay: (plan: Plan) => void;
  /** Segurar a pasta. */
  onHold?: (plan: Plan) => void;
};

/** As fichas em uma pilha de pastas, com a próxima da vez na frente. */
export function FolderStack({ plans, history, now, width, onOpen, onPlay, onHold }: Props) {
  const reduce = useReduceMotion();
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Ao voltar da ficha, as pastas sobem de novo.
  useFocusEffect(
    useCallback(() => {
      setPicked(null);
      return () => clearTimeout(timer.current);
    }, []),
  );

  const open = (plan: Plan) => {
    if (picked) return;
    if (reduce) return onOpen(plan);
    setPicked(plan.id);
    timer.current = setTimeout(() => onOpen(plan), LEAVE_MS);
  };

  const pile = [...plans].reverse();
  return (
    <View style={{ height: (pile.length - 1) * STEP + FRONT }}>
      {pile.map((plan, order) => (
        <Item
          key={plan.id} plan={plan} depth={pile.length - 1 - order} pile={pile.length} order={order} meta={planMeta(plan, history, now)} width={width} picked={picked}
          onOpen={() => open(plan)} onPlay={() => (plan.modality === 'run' ? open(plan) : onPlay(plan))}
          onHold={onHold && (() => !picked && onHold(plan))}
        />
      ))}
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
  corner: { position: 'absolute', right: 18, bottom: 142 - 35 - 29 - PLAY },
  play: { width: PLAY, height: PLAY, borderRadius: PLAY / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  nudge: { marginLeft: 2 },
}));
