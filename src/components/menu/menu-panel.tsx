import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tail } from '@/components/neon';
import type { IconName } from '@/components/onboarding/controls';
import { Seal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { CONTACT } from '@/legal/documents';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { menuTail } from '@/lib/tail';
import { useMyActivities } from '@/profile/data';
import { streak, weekGrid } from '@/profile/stats';
import type { Badge } from '@/profile/badge';
import { fonts, MIN_TOUCH, themed, TIME, useTheme, type Theme } from '@/theme';
import { toneOf } from '@/workouts/more-sports';
import { MENU_FACE, MENU_FACE_LEFT, menuFaceTop } from './place';
import { menuAt, moveMenu } from './state';

/** O meio da foto e de todos os itens. */
const LINE = MENU_FACE_LEFT + MENU_FACE / 2;
const WORDS = LINE + 50;
const CURL = 58;
/** Do último item até o pé do enrolado. */
const CURL_TALL = 60 + CURL * 2 + 14;
const WEEK = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const WEEK_NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
/** Tempo de a tela nova cobrir o menu, para ele fechar sem ninguém ver. */
const COVERED_MS = 650;

/**
 * As cores do menu no modo claro. As do resto do app são mais fundas, para texto pequeno, e aqui pareciam apagadas.
 * Só desenho: o nome ao lado é que informa.
 */
const BRIGHT = { gold: '#f2a900', orange: '#ff7500', red: '#ff3527', purple: '#8b3dff', blue: '#0f7bff', green: '#0fbf5c' };
const paint = ({ dark, colors, modalities }: Theme): typeof BRIGHT =>
  dark ? { gold: colors.gold, orange: modalities.meal.color, red: modalities.crossfit.color, purple: modalities.gym.color, blue: modalities.run.color, green: colors.action } : BRIGHT;

type Item = { label: string; icon: IconName; color: keyof typeof BRIGHT; to: Href | 'mail' };
/** De cima para baixo, na ordem das cores da cauda. */
const ITEMS: Item[] = [
  { label: 'Ranking', icon: 'trophy-outline', color: 'gold', to: '/ranking' },
  { label: 'Sequência', icon: 'fire', color: 'orange', to: '/sequencia' },
  { label: 'Conexões', icon: 'link-variant', color: 'red', to: '/conexoes' },
  { label: 'Exercícios', icon: 'dumbbell', color: 'purple', to: '/exercicios' },
  { label: 'Suporte', icon: 'chat-outline', color: 'blue', to: 'mail' },
  { label: 'Configurações', icon: 'cog-outline', color: 'green', to: '/configuracoes' },
];

type NodeProps = { item: Item; index: number; y: number; size: number; width: number; picked: boolean; badge: number; onPress: () => void };

/** Um item na cauda. Ele acende quando a luz chega nele. */
function Node({ item, index, y, size, width, picked, badge, onPress }: NodeProps) {
  const theme = useTheme();
  const styles = useStyles();
  const color = paint(theme)[item.color];
  const at = 0.13 + index * 0.115;
  const come = useAnimatedStyle(() => {
    const q = interpolate(menuAt.get(), [at, at + 0.16], [0, 1], 'clamp');
    return { opacity: q, transform: [{ translateX: -14 * (1 - q) }] };
  }, [at]);
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(menuAt.get(), [at, at + 0.16], [0.4, 1], 'clamp') }] }), [at]);
  return (
    <Animated.View style={[styles.node, { top: y - size / 2, left: LINE - size / 2, width: width - (LINE - size / 2) - 12 }, come]}>
      <Tap style={styles.row} onPress={onPress} accessibilityLabel={badge ? `${item.label}, ${badge} ${badge === 1 ? 'dia' : 'dias'}` : item.label}>
        <Animated.View
          style={[
            styles.disc,
            { width: size, height: size, borderRadius: size / 2, borderColor: color, backgroundColor: picked ? color : theme.colors.background },
            theme.dark && { boxShadow: `0 0 13px -1px ${color}8c` },
            grow,
          ]}>
          <MaterialCommunityIcons name={item.icon} size={Math.round(size * 0.46)} color={picked ? theme.colors.onColor : color} />
        </Animated.View>
        <Text style={[styles.label, { marginLeft: WORDS - LINE - size / 2 }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {item.label}
        </Text>
        {badge > 0 && (
          <Text style={[styles.badge, { color: theme.modalities.meal.color }]} maxFontSizeMultiplier={1.2}>
            {badge}
          </Text>
        )}
      </Tap>
    </Animated.View>
  );
}

/** Os sete dias da semana, cada um na cor do treino feito. */
function Week() {
  const theme = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const now = useNow(60_000);
  const activities = useMyActivities(user?.uid);
  const days = weekGrid(activities.status === 'ready' ? activities.value : [], new Date(now));
  const done = days.flatMap((d, i) => (d.modality ? [WEEK_NAMES[i]] : []));
  return (
    <View style={styles.week} accessible accessibilityLabel={done.length ? `Treinos desta semana: ${done.join(', ')}` : 'Nenhum treino nesta semana'}>
      {days.map((d, i) => {
        const color = d.modality && toneOf({ modality: d.modality, sport: d.sport }, theme);
        return (
          <View key={i} style={[styles.day, color ? { backgroundColor: color } : null]}>
            <Text style={[styles.dayText, color ? { color: theme.colors.onColor } : null]} maxFontSizeMultiplier={1}>
              {WEEK[i]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** O menu: a cauda do camaleão sai da foto, passa por cada item e termina enrolada. */
export function MenuPanel({ width, name, badge, open }: { width: number; name: string; badge: Badge | null; open: boolean }) {
  const theme = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { user } = useAuth();
  const now = useNow(60_000);
  const activities = useMyActivities(user?.uid);
  const days = activities.status === 'ready' ? streak(activities.value, new Date(now)).days : 0;

  const [picked, setPicked] = useState<number | null>(null);
  const [tint, setTint] = useState(theme.colors.action);
  const tones = paint(theme);
  const shown = useSharedValue(0);
  // Aberto de novo, a cauda volta às cores dela.
  const [was, setWas] = useState(open);
  if (was !== open) {
    setWas(open);
    if (open) setPicked(null);
  }

  // Em tela baixa, os itens se aproximam; se nem assim o enrolado couber, a cauda para no último.
  const from = menuFaceTop(insets.top) + MENU_FACE - 2;
  const room = height - Math.max(insets.bottom, 12) - from - 80;
  const roomy = (room - CURL_TALL) / (ITEMS.length - 1);
  const curls = roomy >= 56;
  const step = Math.min(73, curls ? roomy : (room - 40) / (ITEMS.length - 1));
  const size = Math.min(56, Math.max(MIN_TOUCH, step - 12));
  const spots = ITEMS.map((_, i) => from + 80 + i * step);
  const last = spots[spots.length - 1];

  const drawn = useDerivedValue(() => interpolate(menuAt.get(), [0.1, 1], [0, 1], 'clamp'));
  const words = useAnimatedStyle(() => {
    const p = menuAt.get();
    return { opacity: interpolate(p, [0.35, 1], [0, 1], 'clamp'), transform: [{ translateX: -20 * (1 - Math.min(1, p)) }] };
  });

  const leave = (go: () => void) => {
    go();
    setTimeout(() => {
      moveMenu(false, true);
      shown.set(0);
    }, COVERED_MS);
  };
  const press = (item: Item, i: number) => {
    if (picked !== null) return;
    if (item.to === 'mail') {
      moveMenu(false, reduce);
      Linking.openURL(`mailto:${CONTACT}?subject=${encodeURIComponent('Ajuda com o Fitmeleon')}`).catch(() => notify(`Escreva para ${CONTACT}`));
      return;
    }
    const to = item.to;
    setPicked(i);
    setTint(tones[item.color]);
    shown.set(reduce ? 1 : withTiming(1, { duration: TIME.fade }));
    leave(() => router.push(to));
  };

  return (
    <View style={styles.fill}>
      <Tail
        path={menuTail(LINE, from, spots, curls ? CURL : 0)} width={width} height={height} style={styles.tail}
        colors={ITEMS.map((i) => tones[i.color])} from={[0, spots[0]]} to={[0, last]} drawn={drawn} tint={{ color: tint, shown }}
      />
      <Animated.View style={[styles.words, { top: menuFaceTop(insets.top), height: MENU_FACE }, words]}>
        <View style={styles.who}>
          <View style={styles.shrink}>
            <Tap
              onPress={() => {
                moveMenu(false, reduce);
                router.navigate('/perfil');
              }}
              accessibilityLabel={`${name || 'Seu perfil'}. Abrir o perfil`}>
              <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {name || 'Seu perfil'}
              </Text>
            </Tap>
          </View>
          {badge && <Seal badge={badge} size={20} />}
        </View>
        <Week />
      </Animated.View>
      {ITEMS.map((item, i) => (
        <Node
          key={item.label} item={item} index={i} y={spots[i]} size={size} width={width} picked={picked === i} badge={item.to === '/sequencia' ? days : 0}
          onPress={() => press(item, i)}
        />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  fill: { flex: 1 },
  tail: { position: 'absolute', left: 0, top: 0 },
  words: { position: 'absolute', left: WORDS, right: 12, justifyContent: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.title, fontSize: 23, lineHeight: 28, color: colors.text },
  week: { flexDirection: 'row', gap: 6 },
  day: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  dayText: { fontFamily: fonts.bodySemiBold, fontSize: 10, lineHeight: 13, color: colors.textSecondary },
  node: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'center' },
  disc: { borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 20, lineHeight: 26, color: colors.text },
  badge: { marginRight: 12, fontFamily: fonts.title, fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] },
}));
