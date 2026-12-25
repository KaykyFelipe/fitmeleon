import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { streak, weekGrid } from '@/profile/stats';
import { phrase, type Spark } from '@/profile/streak-spark';
import type { Activity } from '@/profile/types';
import { fonts, SHOW, themed, TIME } from '@/theme';
import { back, out, part } from './pace';
import { LABEL, RISE, usePlace } from './place';
import { Reels } from './reels';
import { Stage } from './stage';
import { WeekDays } from './week-days';

type Props = {
  activities: Activity[];
  now: Date;
  /** O que um treino acabou de acender. Sem isso, a pessoa só veio olhar. */
  spark: Spark | null;
  onLeave: () => void;
  onMonth?: () => void;
};

/**
 * A Sequência em festa. Quando a semana acende, o camaleão pega a faísca do treino e engole; a pele dele racha, a luz sai
 * pelas frestas e estoura; o fogo se junta até virar a chama; o número rola e ele acende o dia com a língua. Um toque pula para o fim; tocar na chama repete.
 */
export function StreakShow({ activities, now, spark, onLeave, onMonth }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { weeks } = streak(activities, now);
  const week = weekGrid(activities, now);
  const today = week.findIndex((d) => d.today);
  const [again, setAgain] = useState(0);
  const [done, setDone] = useState(reduce);

  // Ao repetir, a cena é sempre a inteira, com o dia de hoje (ou o último da semana) como faísca.
  const full = weeks > 0 && (again > 0 || spark?.kind === 'week');
  const latest = week.reduce((last, d, i) => (d.modality ? i : last), -1);
  const target = spark && !again ? spark.lit : again && latest >= 0 ? latest : null;
  const from = spark && !again ? spark.from : again ? Math.max(0, weeks - 1) : weeks;
  const place = usePlace(target ?? today);
  const start = full ? 0 : SHOW.short;
  const clock = useSharedValue<number>(reduce ? SHOW.end : start);
  const buzz = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (reduce) return;
    clock.set(start);
    clock.set(withTiming(SHOW.end, { duration: SHOW.end - start, easing: Easing.linear }));
    const marks: [number, () => void][] = [
      ...(full ? ([[SHOW.bait + SHOW.lick, haptic.tap], [SHOW.crack, haptic.select], [SHOW.crack + 260, haptic.select], [SHOW.blaze, haptic.success], [SHOW.rolled, haptic.select]] as [number, () => void][]) : []),
      ...(target !== null ? ([[SHOW.touch + SHOW.lick, haptic.success]] as [number, () => void][]) : []),
      [SHOW.words, () => setDone(true)],
    ];
    const timers = marks.map(([at, run]) => setTimeout(run, at - start));
    buzz.current = timers;
    return () => timers.forEach(clearTimeout);
  }, [again, clock, full, reduce, start, target]);

  const skip = () => {
    // sem isso, o celular continuaria vibrando pela cena que a pessoa pulou
    buzz.current.forEach(clearTimeout);
    cancelAnimation(clock);
    clock.set(SHOW.end);
    setDone(true);
  };
  const replay = () => {
    if (weeks === 0) return;
    haptic.tap();
    setDone(false);
    setAgain(again + 1);
  };

  const label = useAnimatedStyle(() => {
    const k = out(part(clock.get(), SHOW.settle + 180, SHOW.settle + 180 + TIME.swap));
    return { opacity: k, transform: [{ translateY: (1 - k) * 16 }] };
  });
  const number = useAnimatedStyle(() => {
    const k = part(clock.get(), SHOW.settle - 60, SHOW.settle + 160);
    return { opacity: k, transform: [{ scale: 0.5 + 0.5 * back(k) }] };
  });
  const card = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - out(part(clock.get(), SHOW.card, SHOW.card + RISE))) * (place.height - place.card + 80) }] }));
  const words = useAnimatedStyle(() => {
    const k = out(part(clock.get(), SHOW.words, SHOW.words + TIME.swap));
    return { opacity: k, transform: [{ translateY: (1 - k) * 14 }] };
  });
  const digits = String(weeks).length;
  const size = place.flame * (digits > 2 ? 0.26 : digits > 1 ? 0.36 : 0.42);
  const title = weeks === 0 ? 'Chama apagada' : weeks === 1 ? 'semana seguida' : 'semanas seguidas';

  return (
    <Pressable style={styles.screen} onPress={done ? undefined : skip} accessible={false}>
      <Animated.View style={[styles.line, { top: place.label, height: LABEL }, label]}>
        <Text style={styles.title} accessibilityRole="header" accessibilityLabel={weeks === 0 ? title : `${weeks} ${title}`} maxFontSizeMultiplier={1.15} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
      </Animated.View>
      <Animated.View style={[styles.place, { top: place.card, left: place.side, right: place.side }, card]}>
        <WeekDays week={week} target={target} size={place.ball.size} clock={clock} />
      </Animated.View>
      <Animated.View style={[styles.place, { top: place.words, left: place.side, right: place.side }, words]}>
        <Text style={styles.words} maxFontSizeMultiplier={1.3} numberOfLines={2} adjustsFontSizeToFit>
          {phrase(spark?.kind ?? null, weeks, week)}
        </Text>
      </Animated.View>

      <Stage clock={clock} place={place} full={full} modality={week[target ?? latest]?.modality ?? null} licks={target !== null} out={weeks === 0} />

      {weeks > 0 && (
        <Animated.View style={[styles.line, { top: place.flameTop + place.flameTall * 0.71 - size * 0.58 }, number]} aria-hidden>
          <Reels key={again} from={from} to={weeks} size={size} clock={clock} />
        </Animated.View>
      )}
      {done && weeks > 0 && !reduce && (
        <Pressable
          style={[styles.place, { top: place.flameTop, left: (place.width - place.flame) / 2, width: place.flame, height: place.flameTall }]}
          onPress={replay}
          accessibilityRole="button"
          accessibilityLabel="Rever a animação"
        />
      )}

      <Animated.View style={[styles.foot, { left: place.side, right: place.side, bottom: place.foot }, words]} pointerEvents={done ? 'auto' : 'none'}>
        <Cta label="Continuar" onPress={onLeave} />
        {onMonth && <TextButton label="Ver o mês no Perfil" onPress={onMonth} />}
      </Animated.View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: colors.background, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  place: { position: 'absolute' },
  title: { fontFamily: fonts.title, fontSize: 27, lineHeight: 34, color: colors.text },
  words: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.soft, textAlign: 'center', paddingHorizontal: 8 },
  foot: { position: 'absolute', gap: 4 },
}));
