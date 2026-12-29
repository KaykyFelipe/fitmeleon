import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { modalityLabel } from '@/components/profile/modality-picker';
import { iconOf } from '@/components/workouts/activity-row';
import type { DayCell } from '@/profile/stats';
import { fonts, mix, SHOW, STAGGER, themed, useTheme } from '@/theme';
import { cooled, flight } from './coin';
import { back, out, part, shake, there } from './pace';
import { DAY_ROW } from './place';
import { toneOf } from '@/workouts/more-sports';

const LETTERS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/** O buraco em brasa, do mais quente ao mais frio. */
const FORGE = ['#fffaf0', '#ffd35c'];
const BAND = '#ff9d2e';

type Hit = { size: number; color: string; children: ReactNode; clock: SharedValue<number> };

/**
 * A ficha do dia, com espessura de verdade: a face, o verso e a beirada saem do mesmo ângulo. Nasce no buraco em brasa,
 * salta girando, mostra o ícone no alto, cai e assenta com um amassado de mola.
 */
function Coin({ size, color, children, clock }: Hit) {
  const styles = useStyles();
  const { lift } = useTheme();
  const thick = size * 0.3;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const dark = mix(color, '#000000', 0.34);
  const light = lift(color, 0.3);
  const whole = useAnimatedStyle(() => {
    const t = clock.get();
    const { up, scale } = flight(t, size);
    const press = shake(t - SHOW.land, 150, 62);
    return { opacity: t >= SHOW.leap ? 1 : 0, transform: [{ translateY: -up }, { scale }, { scaleX: 1 + press * 0.3 }, { scaleY: 1 - press * 0.34 }] };
  });
  const front = useAnimatedStyle(() => {
    const a = flight(clock.get(), size).turn;
    return { opacity: Math.cos(a) >= 0 ? 1 : 0, transform: [{ translateY: (-thick / 2) * Math.sin(a) }, { scaleY: Math.max(0.01, Math.abs(Math.cos(a))) }], backgroundColor: cooled(clock.get(), color) };
  });
  const rear = useAnimatedStyle(() => {
    const a = flight(clock.get(), size).turn;
    return { opacity: Math.cos(a) < 0 ? 1 : 0, transform: [{ translateY: (thick / 2) * Math.sin(a) }, { scaleY: Math.max(0.01, Math.abs(Math.cos(a))) }], backgroundColor: cooled(clock.get(), light) };
  });
  // A beirada: o disco de trás e a faixa entre os dois.
  const under = useAnimatedStyle(() => {
    const a = flight(clock.get(), size).turn;
    const far = Math.cos(a) >= 0 ? 1 : -1;
    return { transform: [{ translateY: (far * thick * Math.sin(a)) / 2 }, { scaleY: Math.max(0.01, Math.abs(Math.cos(a))) }], backgroundColor: cooled(clock.get(), dark) };
  });
  const rim = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.001, Math.abs(Math.sin(flight(clock.get(), size).turn))) }], backgroundColor: cooled(clock.get(), dark) }));
  const face = useAnimatedStyle(() => ({ opacity: part(clock.get(), SHOW.leap + 160, SHOW.leap + 420) }));
  // O brilho que passa pela face depois de assentar.
  const shine = useAnimatedStyle(() => {
    const k = part(clock.get(), SHOW.land + 240, SHOW.land + 640);
    return { opacity: k > 0 && k < 1 ? 0.65 : 0, transform: [{ translateX: (k * 2 - 1) * size * 1.1 }, { rotate: '22deg' }] };
  });
  return (
    <Animated.View style={[styles.fill, round, whole]}>
      <Animated.View style={[styles.fill, round, under]} />
      <Animated.View style={[styles.fill, { width: size, height: thick }, rim]} />
      <Animated.View style={[styles.fill, round, rear]}>
        <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size, borderWidth: size * 0.06, borderColor: dark, opacity: 0.35 }} />
      </Animated.View>
      <Animated.View style={[styles.fill, round, styles.clip, front]}>
        <Animated.View style={face}>{children}</Animated.View>
        <Animated.View style={[styles.shine, { width: size * 0.26, height: size * 1.5 }, shine]} />
      </Animated.View>
    </Animated.View>
  );
}

/** O buraco do dia: a brasa cai nele, ele fica branco de quente, solta a ficha e vai apagando até ela voltar. */
function Socket({ size, clock }: { size: number; clock: SharedValue<number> }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const cold = colors.divider;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const hole = useAnimatedStyle(() => {
    const t = clock.get();
    const puff = there(part(t, SHOW.touch, SHOW.leap + 60));
    return {
      opacity: t >= SHOW.touch && t < SHOW.land ? 1 : 0,
      backgroundColor: interpolateColor(t, [SHOW.touch, SHOW.touch + 90, SHOW.leap, SHOW.land - 160], [cold, FORGE[0], FORGE[1], cold]),
      transform: [{ scale: 1 + puff * 0.2 + Math.sin(t / 13) * 0.03 * puff }],
    };
  });
  return <Animated.View style={[styles.fill, round, hole]} />;
}

function Day({ cell, i, size, target, clock }: { cell: DayCell; i: number; size: number; target: number | null; clock: SharedValue<number> }) {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const hit = target === i;
  const start = SHOW.days + i * STAGGER;
  const lit = useAnimatedStyle(() => {
    const k = part(clock.get(), start, start + 260);
    return { opacity: k > 0 ? 1 : 0, transform: [{ scale: k > 0 ? 0.4 + 0.6 * back(k) : 0 }] };
  });
  // O baque anda pela barra: cada vizinho pula um pouco depois e um pouco menos.
  const away = target === null || hit ? 0 : Math.abs(target - i);
  const hop = useAnimatedStyle(() => {
    if (away === 0) return { transform: [{ translateY: 0 }, { rotate: '0deg' }] };
    const t = clock.get() - SHOW.land - away * 46;
    const k = there(part(t, 0, 250));
    return { transform: [{ translateY: (-13 / Math.sqrt(away)) * out(k) + shake(t - 250, 90, 40) * 3 }, { rotate: `${(i < (target ?? 0) ? -1 : 1) * k * (14 / away)}deg` }] };
  });
  const color = cell.modality ? toneOf({ modality: cell.modality, sport: cell.sport }, theme) : colors.divider;
  const round = { width: size, height: size, borderRadius: size / 2 };
  const icon = cell.modality && <MaterialCommunityIcons name={iconOf(cell.modality, cell.sport)} size={Math.round(size * 0.56)} color={colors.onColor} />;
  return (
    <View style={[styles.column, hit && styles.above]}>
      <Text style={[styles.letter, cell.today && styles.now]} maxFontSizeMultiplier={1.2}>
        {LETTERS[i]}
      </Text>
      <Animated.View style={[styles.ball, round, { marginTop: 11 + (34 - size) / 2 }, cell.future ? styles.future : styles.past, hop]}>
        {cell.today && <View style={[styles.today, { width: size + 8, height: size + 8, borderRadius: size }]} />}
        {hit && <Socket size={size} clock={clock} />}
        {hit ? (
          <Coin size={size} color={color} clock={clock}>
            {icon}
          </Coin>
        ) : (
          icon && <Animated.View style={[styles.fill, round, { backgroundColor: color }, lit]}>{icon}</Animated.View>
        )}
      </Animated.View>
    </View>
  );
}

/** A faixa de fogo que liga dois dias seguidos. A do dia novo escorre até ele quando a ficha bate. */
function Link({ i, size, target, clock }: { i: number; size: number; target: number | null; clock: SharedValue<number> }) {
  const styles = useStyles();
  const fresh = target === i || target === i - 1;
  const start = fresh ? SHOW.land + 40 : SHOW.days + i * STAGGER + 120;
  const width = useAnimatedStyle(() => {
    const k = out(part(clock.get(), start, start + (fresh ? 320 : 200)));
    return { opacity: k > 0 ? 1 : 0, transform: [{ scaleX: Math.max(0.001, k) }] };
  });
  return (
    <Animated.View
      style={[styles.link, { left: `${((i - 0.5) / 7) * 100}%`, top: 61 - size * 0.17, height: size * 0.34, transformOrigin: target === i - 1 ? '100% 50%' : '0% 50%' }, width]}
    />
  );
}

/** Os sete dias da semana, cada um na cor e no ícone do treino, com os seguidos ligados pelo fogo. `target` é o que a brasa acende. */
export function WeekDays({ week, target, size, clock }: { week: DayCell[]; target: number | null; size: number; clock: SharedValue<number> }) {
  const styles = useStyles();
  const said = week.map((d, i) => (d.future ? null : `${NAMES[i]}${d.today ? ', hoje' : ''}: ${d.modality ? modalityLabel(d.modality, d.sport) : 'sem treino'}`)).filter(Boolean);
  return (
    <View style={styles.card} accessible accessibilityLabel={`Nesta semana. ${said.join('. ')}`}>
      <View style={styles.links}>{week.map((cell, i) => i > 0 && cell.modality && week[i - 1].modality && <Link key={i} i={i} size={size} target={target} clock={clock} />)}</View>
      {week.map((cell, i) => (
        <Day key={i} cell={cell} i={i} size={size} target={target} clock={clock} />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: {
    height: DAY_ROW, flexDirection: 'row', paddingHorizontal: 9, borderRadius: 24, borderCurve: 'continuous',
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  column: { flex: 1, alignItems: 'center' },
  /** A ficha passa por cima dos vizinhos enquanto está no ar. */
  above: { zIndex: 1 },
  links: { position: 'absolute', left: 9, right: 9, top: 0, bottom: 0 },
  link: { position: 'absolute', width: `${100 / 7}%`, backgroundColor: BAND, opacity: 0 },
  letter: { marginTop: 13, height: 20, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  now: { fontFamily: fonts.titleMedium, color: colors.text },
  ball: { alignItems: 'center', justifyContent: 'center' },
  past: { backgroundColor: colors.divider },
  future: { borderWidth: 1.5, borderColor: colors.cardBorder },
  today: { position: 'absolute', borderWidth: 2, borderColor: colors.text },
  fill: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  shine: { position: 'absolute', backgroundColor: '#ffffff', opacity: 0 },
}));
