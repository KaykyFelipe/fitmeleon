import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Face } from '@/components/face';
import { Tail } from '@/components/neon';
import { Chameleon } from '@/components/onboarding/chameleon';
import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { useOpenPerson } from '@/feed/open-person';
import { useReduceMotion } from '@/lib/motion';
import { podiumTail } from '@/lib/tail';
import type { Ranked } from '@/profile/rank';
import { fonts, themed, useTheme } from '@/theme';

/** Alturas a partir do alto do pódio: o camaleão e a foto do primeiro cabem acima do degrau dele. */
const FLOOR = 402;
const TOPS = [222, 276, 306] as const;
const FACES = [80, 66, 66] as const;
/** Quanto fica entre o degrau e a foto: nome e dias. */
const WORDS = 50;
const DRAW_MS = 1300;
const DRAW = Easing.bezier(0.45, 0, 0.2, 1);
/** Em que coluna fica cada lugar: segundo, primeiro, terceiro. */
const COLUMN = [1, 0, 2] as const;

/** Ouro, prata e bronze. No claro, escuros o bastante para ler. */
const useMedals = () => (useTheme().dark ? ['#ffd35c', '#c3cbd6', '#e8935a'] : ['#8a6800', '#5d6774', '#a9571f']);

export const daysText = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

type Props = { top: Ranked[]; width: number; /** Quem é a própria pessoa, e a foto dela. */ me: { id: string; url: string | null } };

/** A foto de quem está no pódio: tocar abre o perfil. */
function Champion({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const open = useOpenPerson(id);
  return (
    <Tap onPress={open} accessibilityLabel={`Perfil de ${label}`}>
      {children}
    </Tap>
  );
}

/** Os três primeiros. A cauda do camaleão desenha os degraus e termina enrolada embaixo do primeiro. */
export function Podium({ top, width, me }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const medals = useMedals();
  const drawn = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) drawn.set(withDelay(120, withTiming(1, { duration: DRAW_MS, easing: DRAW })));
  }, [drawn, reduce]);
  const step = width / 3;
  const { modalities } = theme;
  const enter = (place: number) => (reduce ? undefined : FadeInDown.duration(320).delay(260 + (2 - place) * 170));
  return (
    <View style={{ width, height: FLOOR + 8 }}>
      <Tail
        path={podiumTail(width, FLOOR, TOPS)} width={width} height={FLOOR} style={styles.tail} drawn={drawn}
        colors={[theme.colors.action, modalities.run.color, modalities.gym.color, modalities.crossfit.color, modalities.meal.color]} from={[0, 0]} to={[width, 0]}
      />
      {top.slice(0, 3).map((person, place) => {
        const medal = medals[place];
        const size = FACES[place];
        const first = place === 0;
        return (
          <Animated.View
            key={person.id} entering={enter(place)} accessible accessibilityLabel={`${place + 1}º lugar: ${person.id === me.id ? 'você' : person.name}, ${daysText(person.days)}`}
            style={[styles.person, { left: COLUMN[place] * step, width: step, height: TOPS[place] - 8 }]}>
            {first && (
              <View style={styles.pet}>
                <Chameleon size={112} color={modalities[person.modality].color} look={{ x: 0, y: 0.7 }} />
              </View>
            )}
            <Champion id={person.id} label={person.name}>
            <View style={[styles.ring, { borderColor: medal, borderRadius: size / 2 }, theme.dark && { boxShadow: `0 0 16px -2px ${medal}99` }]}>
              <Face name={person.name} url={person.id === me.id ? me.url : null} size={size - 6} />
            </View>
            </Champion>
            <View style={styles.words}>
              <View style={styles.days}>
                <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {person.name}
                </Text>
                <VipSeal id={person.id} size={16} />
              </View>
              <View style={styles.days}>
                <MaterialCommunityIcons name="fire" size={15} color={modalities.meal.color} />
                <Text style={styles.count} numberOfLines={1} maxFontSizeMultiplier={1.15}>
                  {daysText(person.days)}
                </Text>
              </View>
            </View>
          </Animated.View>
        );
      })}
      {top.slice(0, 3).map((person, place) => (
        <Animated.View
          key={person.id} entering={reduce ? undefined : FadeIn.duration(360).delay(900)} aria-hidden
          style={[styles.place, { left: COLUMN[place] * step, width: step, top: TOPS[place] + (place === 0 ? 12 : 22) }]}>
          <Text style={[styles.number, { color: medals[place] }]} maxFontSizeMultiplier={1}>
            {place + 1}
          </Text>
        </Animated.View>
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  tail: { position: 'absolute', left: 0, top: 0 },
  person: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 4 },
  /** Atrás da foto, só a cabeça dele aparece. */
  pet: { marginBottom: -30 },
  ring: { borderWidth: 3, backgroundColor: colors.background },
  words: { height: WORDS, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  name: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  days: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  count: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  place: { position: 'absolute', alignItems: 'center' },
  number: { fontFamily: fonts.title, fontSize: 40, lineHeight: 46 },
}));
