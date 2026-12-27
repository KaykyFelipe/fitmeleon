import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { streak, weekGrid } from '@/profile/stats';
import { phrase, type Spark } from '@/profile/streak-spark';
import type { Activity } from '@/profile/types';
import { fonts, SHOW, themed, TIME, useTheme } from '@/theme';
import { back, out, part, shake } from './pace';
import { RISE, SIGN, usePlace } from './place';
import { Reels } from './reels';
import { useShowSound } from './sound';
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
 * A Sequência em festa. Na cena inteira, o camaleão pega a faísca do treino e engole; a pele dele racha, a luz sai
 * pelas frestas e estoura; o fogo se junta até virar a chama; o número rola. Uma brasa salta dela, cai na barra e forja a ficha do dia, que salta girando e bate no lugar. Um toque pula para o fim; tocar na chama repete.
 */
export function StreakShow({ activities, now, spark, onLeave, onMonth }: Props) {
  const { dark } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { days } = streak(activities, now);
  const week = weekGrid(activities, now);
  const today = week.findIndex((d) => d.today);
  const [again, setAgain] = useState(0);
  const [done, setDone] = useState(reduce);

  // Ao repetir, a cena é sempre a inteira, com o dia de hoje (ou o último da semana) como faísca.
  const full = days > 0 && (again > 0 || Boolean(spark?.full));
  const latest = week.reduce((last, d, i) => (d.modality ? i : last), -1);
  const target = spark && !again ? spark.lit : again && latest >= 0 ? latest : null;
  const from = spark && !again ? spark.from : again ? Math.max(0, days - 1) : days;
  const place = usePlace(target ?? today, String(days).length);
  const start = full ? 0 : SHOW.short;
  const clock = useSharedValue<number>(reduce ? SHOW.end : start);
  const buzz = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sound = useShowSound();
  const chimed = useRef(false);

  useEffect(() => {
    chimed.current = false;
    if (reduce) {
      if (target !== null) sound.chime();
      return;
    }
    // Quem só veio olhar não ouve nada.
    if (full || target !== null) sound.open(full);
    clock.set(start);
    clock.set(withTiming(SHOW.end, { duration: SHOW.end - start, easing: Easing.linear }));
    const marks: [number, () => void][] = [
      ...(full ? ([[SHOW.bait + SHOW.lick, haptic.tap], [SHOW.crack, haptic.select], [SHOW.crack + 260, haptic.select], [SHOW.blaze, haptic.success]] as [number, () => void][]) : []),
      ...(target !== null
        ? ([[SHOW.rolled, haptic.select], [SHOW.ember, sound.day], [SHOW.touch, haptic.select], [SHOW.leap, haptic.tap], [SHOW.land, () => {
            chimed.current = true;
            haptic.success();
          }]] as [number, () => void][])
        : []),
      [SHOW.words, () => setDone(true)],
    ];
    const timers = marks.map(([at, run]) => setTimeout(run, at - start));
    buzz.current = timers;
    return () => {
      timers.forEach(clearTimeout);
      sound.hush();
    };
  }, [again, clock, full, reduce, sound, start, target]);

  const skip = () => {
    // sem isso, o celular continuaria vibrando pela cena que a pessoa pulou
    buzz.current.forEach(clearTimeout);
    // Pulou antes de o dia acender: a conquista toca agora. Depois disso, ela termina sozinha.
    if (!chimed.current) {
      sound.hush();
      if (target !== null) sound.chime();
    }
    cancelAnimation(clock);
    clock.set(SHOW.end);
    setDone(true);
  };
  const replay = () => {
    if (days === 0) return;
    haptic.tap();
    setDone(false);
    setAgain(again + 1);
  };

  const label = useAnimatedStyle(() => {
    const k = out(part(clock.get(), SHOW.settle + 180, SHOW.settle + 180 + TIME.swap));
    return { opacity: k, transform: [{ translateX: (1 - k) * -14 }] };
  });
  const number = useAnimatedStyle(() => {
    const k = part(clock.get(), SHOW.settle - 60, SHOW.settle + 160);
    return { opacity: k, transform: [{ scale: 0.5 + 0.5 * back(k) }] };
  });
  // Com o baque da ficha, a barra afunda e volta.
  const card = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - out(part(clock.get(), SHOW.card, SHOW.card + RISE))) * (place.height - place.card + 80) + (target === null ? 0 : shake(clock.get() - SHOW.land, 130, 50) * 9) }],
  }));
  const words = useAnimatedStyle(() => {
    const k = out(part(clock.get(), SHOW.words, SHOW.words + TIME.swap));
    return { opacity: k, transform: [{ translateY: (1 - k) * 14 }] };
  });
  const size = place.number;
  const plural = days === 1 ? '' : 's';
  const text = { fontSize: Math.round(size * SIGN.text), lineHeight: Math.round(size * SIGN.line) };

  return (
    <Pressable style={styles.screen} onPress={done ? undefined : skip} accessible={false}>
      {/* O número e o texto são uma peça só, centrada embaixo da chama. */}
      <View
        style={[styles.sign, { top: place.sign, height: size, gap: size * SIGN.gap }]}
        accessible
        accessibilityRole="header"
        accessibilityLabel={days === 0 ? 'Chama apagada' : `${days} dia${plural} seguido${plural}`}>
        {days > 0 && (
          <Animated.View style={number}>
            <Reels key={again} from={from} to={days} size={size} color={dark ? '#ffb23e' : '#d8440e'} clock={clock} />
          </Animated.View>
        )}
        <Animated.View style={label}>
          <Text style={[styles.title, text]} maxFontSizeMultiplier={1}>
            {days === 0 ? 'Chama apagada' : `dia${plural}\nseguido${plural}`}
          </Text>
        </Animated.View>
      </View>
      <Animated.View style={[styles.place, { top: place.card, left: place.side, right: place.side }, card]}>
        <WeekDays week={week} target={target} size={place.ball.size} clock={clock} />
      </Animated.View>
      <Animated.View style={[styles.place, { top: place.words, left: place.side, right: place.side }, words]}>
        <Text style={styles.words} maxFontSizeMultiplier={1.3} numberOfLines={2} adjustsFontSizeToFit>
          {phrase(spark !== null, days, week)}
        </Text>
      </Animated.View>

      <Stage clock={clock} place={place} full={full} modality={week[target ?? latest]?.modality ?? null} lights={target !== null} out={days === 0} />

      {done && days > 0 && !reduce && (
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
  sign: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  place: { position: 'absolute' },
  title: { fontFamily: fonts.title, letterSpacing: -0.3, color: colors.text, includeFontPadding: false },
  words: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.soft, textAlign: 'center', paddingHorizontal: 8 },
  foot: { position: 'absolute', gap: 4 },
}));
