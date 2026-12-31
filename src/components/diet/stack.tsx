import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { isBlank, type Meal } from '@/nutrition/diet';
import { GLIDE, TIME } from '@/theme';
import { count } from '@/workouts/describe';
import { INK, MealFolder } from './folder';

/** Os mesmos tamanhos da pilha de fichas. */
const STEP = 56;
const FRONT = 142;
const BACK = 110;
const CHECK = 50;
/** As outras começam a cair, e a refeição já abre por cima da escolhida. */
const LEAVE_MS = 130;
/** A que foi comida desce, some e reaparece lá atrás. */
const DROP_MS = 260;

type ItemProps = { meal: Meal; slot: number; pile: number; width: number; done: boolean; picked: string | null; onOpen: () => void; onCheck: () => void };

function Item({ meal, slot, pile, width, done, picked, onOpen, onCheck }: ItemProps) {
  const reduce = useReduceMotion();
  const [first] = useState(slot);
  const enter = useSharedValue(reduce ? 1 : 0);
  const leave = useSharedValue(0);
  const top = useSharedValue(slot * STEP);
  const seen = useSharedValue(1);
  const before = useRef({ slot, pile });
  const mine = picked === meal.id;
  useEffect(() => {
    if (!reduce) enter.set(withDelay(first * 70, withSpring(1, GLIDE)));
  }, [enter, first, reduce]);
  useEffect(() => {
    if (picked === null || reduce) leave.set(picked === null && !reduce ? withSpring(0, GLIDE) : 0);
    else if (mine) leave.set(withDelay(LEAVE_MS + 40, withTiming(1, { duration: 160 })));
    else leave.set(withDelay(slot * 18, withTiming(1, { duration: 240, easing: Easing.in(Easing.quad) })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leave, mine, picked, reduce]);
  useEffect(() => {
    const was = before.current;
    before.current = { slot, pile };
    if (was.slot === slot) return;
    if (reduce) return top.set(slot * STEP);
    const left = was.slot === was.pile - 1 && slot < was.slot;
    if (!left) return top.set(withSpring(slot * STEP, GLIDE));
    top.set(withSequence(withTiming(was.slot * STEP + 170, { duration: DROP_MS, easing: Easing.in(Easing.quad) }), withTiming(slot * STEP - 40, { duration: 1 }), withSpring(slot * STEP, GLIDE)));
    seen.set(withSequence(withDelay(DROP_MS / 2, withTiming(0, { duration: DROP_MS / 2 })), withDelay(20, withTiming(1, { duration: TIME.fade }))));
  }, [pile, reduce, seen, slot, top]);

  const tilt = first % 2 ? 9 : -9;
  const place = useAnimatedStyle(() => {
    const [e, l] = [1 - enter.get(), leave.get()];
    const y = top.get() + e * 380;
    if (mine) return { opacity: 1 - l, transform: [{ translateY: y }, { rotate: '0deg' }] };
    return { opacity: seen.get() * (1 - Math.max(0, l)), transform: [{ translateY: y + l * 300 }, { rotate: `${e * tilt + l * [3, -4, 4][first % 3]!}deg` }] };
  });

  const depth = pile - 1 - slot;
  const front = depth === 0;
  const blank = isBlank(meal);
  const meta = blank ? 'Vazia' : count(meal.options.filter((o) => o.items.length > 0).length, 'opção', 'opções');
  return (
    <Animated.View style={[styles.item, { zIndex: slot }, place]} exiting={reduce ? undefined : FadeOut.duration(TIME.fade)}>
      <Tap onPress={onOpen} accessibilityLabel={`${meal.name}, ${meal.time}. ${meta}${done ? '. Comido' : ''}`}>
        <MealFolder
          name={meal.name} kind={meal.kind} time={meal.time} meta={meta} width={width} height={front ? FRONT : BACK} depth={depth} done={done} gap={front ? CHECK + 12 : 0}
          side={depth % 2 === 1 ? 1 : depth >= 2 && depth === pile - 1 ? 0 : 2}
        />
      </Tap>
      {front && (
        <View style={styles.corner}>
          <Tap style={styles.check} onPress={onCheck} {...(blank && !done ? { accessibilityLabel: `Montar: ${meal.name}` } : { accessibilityRole: 'checkbox', 'aria-checked': done, accessibilityLabel: `Comi: ${meal.name}` })}>
            <MaterialCommunityIcons name={done ? 'undo-variant' : blank ? 'plus' : 'check-bold'} size={blank && !done ? 30 : 25} color="#ff9d2e" />
          </Tap>
        </View>
      )}
    </Animated.View>
  );
}

type Props = {
  /** De trás para a frente: a última é a próxima refeição. */
  pile: Meal[];
  eaten: (id: string) => boolean;
  width: number;
  onOpen: (meal: Meal) => void;
  onCheck: (meal: Meal) => void;
};

/** As refeições do dia em uma pilha de pastas. A que a pessoa marca vai para trás, e a próxima aparece. */
export function MealStack({ pile, eaten, width, onOpen, onCheck }: Props) {
  const reduce = useReduceMotion();
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useFocusEffect(
    useCallback(() => {
      setPicked(null);
      return () => clearTimeout(timer.current);
    }, []),
  );
  const open = (meal: Meal) => {
    if (picked) return;
    if (reduce) return onOpen(meal);
    setPicked(meal.id);
    timer.current = setTimeout(() => onOpen(meal), LEAVE_MS);
  };
  // Sempre na mesma ordem na árvore: trocar de lugar só anima, sem montar de novo.
  const fixed = [...pile].sort((a, b) => (a.id < b.id ? -1 : 1));
  return (
    <View style={{ height: (pile.length - 1) * STEP + FRONT }}>
      {fixed.map((meal) => (
        <Item key={meal.id} meal={meal} slot={pile.indexOf(meal)} pile={pile.length} width={width} done={eaten(meal.id)} picked={picked} onOpen={() => open(meal)} onCheck={() => onCheck(meal)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { position: 'absolute', left: 0, right: 0 },
  corner: { position: 'absolute', right: 18, top: 62 },
  check: { width: CHECK, height: CHECK, borderRadius: CHECK / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: INK },
});
