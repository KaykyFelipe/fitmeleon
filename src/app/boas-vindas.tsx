import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLogoOnScreen } from '@/components/hidden-logo';
import { Flame } from '@/components/onboarding/art';
import { Chameleon } from '@/components/onboarding/chameleon';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Glow } from '@/components/onboarding/glow';
import { DrawnStroke, TailUnderline, WriteOn } from '@/components/onboarding/handwriting';
import { Reveal } from '@/components/onboarding/reveal';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, useTheme } from '@/theme';

type TileId = 'run' | 'gym' | 'crossfit' | 'meal';
const ORDER: TileId[] = ['run', 'gym', 'crossfit', 'meal'];
const TURN = 1900;
/** A mesma logo para fundo escuro e para fundo claro. */
const NEON = require('@/assets/brand/fitmeleon-logotipo-neon.png');
const INK = require('@/assets/brand/fitmeleon-logotipo-neon-claro.png');

/** Cartão que acende na cor da modalidade quando chega a sua vez. */
function Tile({ id, active, index, short, children }: { id: TileId; active: boolean; index: number; short: boolean; children: ReactNode }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { color, label } = modalities[id];
  return (
    <Reveal delay={250 + index * 90} pop style={styles.tileCell}>
      <Animated.View
        style={[
          styles.tile,
          short && styles.tileShort,
          {
            borderColor: active ? color : colors.cardBorder,
            backgroundColor: active ? `${color}24` : colors.card,
            transform: [{ scale: active ? 1.03 : 1 }],
            transitionProperty: ['borderColor', 'backgroundColor', 'transform'],
            transitionDuration: 450,
          },
        ]}>
        <View style={styles.tileArt}>{children}</View>
        <Text style={[styles.tileLabel, { color }]}>{label}</Text>
      </Animated.View>
    </Reveal>
  );
}

const Bars = ({ active }: { active: boolean }) => {
  const { modalities } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.bars}>
      {[18, 30, 24, 42].map((h, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            { height: active ? h : 12, backgroundColor: modalities.gym.color, transitionProperty: 'height', transitionDuration: 420, transitionDelay: i * 70 },
          ]}
        />
      ))}
    </View>
  );
};

export default function BoasVindasScreen() {
  const { colors, dark, modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReduceMotion();
  useLogoOnScreen(useIsFocused());
  /** Celular baixo: tudo um pouco menor, para caber sem rolar. */
  const short = useWindowDimensions().height < 740;
  const [turn, setTurn] = useState(0);
  const active = ORDER[turn % ORDER.length]!;
  const color = modalities[active].color;

  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => setTurn((t) => t + 1), TURN);
    return () => clearInterval(timer);
  }, [reduce]);

  return (
    <View style={styles.screen}>
      <Glow color={color} strength={0.3} />
      <ScrollView
        style={[styles.flex, { marginTop: insets.top }]}
        contentContainerStyle={[styles.content, { paddingTop: 20 }]}
        showsVerticalScrollIndicator={false}>
        <Reveal style={styles.center}>
          <Image source={dark ? NEON : INK} style={styles.logo} contentFit="contain" accessibilityLabel="Fitmeleon" />
        </Reveal>

        <View style={[styles.middle, short && styles.middleShort]}>
          <Reveal delay={120} pop style={styles.center}>
            <Chameleon size={short ? 78 : 118} color={color} look={{ x: turn % 2 ? 0.9 : -0.9, y: turn % 4 < 2 ? 0.7 : 1 }} />
          </Reveal>

          <View style={styles.bento} aria-hidden>
            <Tile id="run" index={0} short={short} active={active === 'run'}>
              {/* A chave refaz o percurso a cada vez. */}
              <DrawnStroke
                key={active === 'run' ? turn : 'parado'}
                d="M6 40 C20 10 34 46 50 28 C66 10 74 40 94 10"
                length={140}
                width={110}
                height={50}
                viewBox="0 0 100 50"
                color={modalities.run.color}
                duration={active === 'run' ? 1100 : 0}
              />
            </Tile>
            <Tile id="gym" index={1} short={short} active={active === 'gym'}>
              <Bars active={active === 'gym'} />
            </Tile>
            <Tile id="crossfit" index={2} short={short} active={active === 'crossfit'}>
              <Text style={styles.timer}>6:48</Text>
            </Tile>
            <Tile id="meal" index={3} short={short} active={active === 'meal'}>
              <MaterialCommunityIcons name="food-apple" size={40} color={modalities.meal.color} />
            </Tile>
          </View>

          <View style={styles.center}>
            <Reveal delay={600}>
              <Text style={styles.title} accessibilityRole="header">
                Seu treino tem cor.
              </Text>
            </Reveal>
            <WriteOn text="mostra a sua" size={34} color={colors.text} delay={1000} />
            <TailUnderline color={color} delay={1600} width={180} />
          </View>
          <Reveal delay={800} style={styles.streak}>
            <Flame size={18} />
            <Text style={styles.text}>Treino, prato e turma num lugar só</Text>
          </Reveal>
        </View>
      </ScrollView>
      <Reveal delay={900} style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Cta label="Começar" onPress={() => router.push('/onboarding')} />
        <TextButton label="Já tenho conta" onPress={() => router.push('/entrar')} />
      </Reveal>
    </View>
  );
}

const useStyles = themed(({ colors, modalities }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  flex: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 12, gap: 20 },
  center: { alignItems: 'center' },
  logo: { width: 204, height: 33 },
  middle: { flex: 1, justifyContent: 'center', gap: 22 },
  middleShort: { gap: 14 },
  bento: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  tileCell: { width: '48%' },
  tile: { height: 108, borderRadius: 22, borderWidth: 1.5, padding: 12, justifyContent: 'space-between' },
  tileShort: { height: 82, padding: 10 },
  tileArt: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: fonts.bodySemiBold, fontSize: 13 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, height: 44 },
  bar: { width: 11, borderRadius: 4 },
  timer: { fontFamily: fonts.title, fontSize: 34, color: modalities.crossfit.color },
  title: { fontFamily: fonts.title, fontSize: 32, lineHeight: 40, color: colors.text, textAlign: 'center' },
  streak: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  actions: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 8, gap: 4 },
}));
