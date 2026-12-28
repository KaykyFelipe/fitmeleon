import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SportCatalog } from '@/components/training/sport-catalog';
import { DRAWINGS } from '@/components/training/sport-face';
import { Tap } from '@/components/tap';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { addSport, chooseSport, leaveSport, useMySports } from '@/workouts/sport';
import { kindOfSport, SPORT, type Sport } from '@/workouts/sports';

const close = () => router.dismissTo('/treinos');

/** Um esporte que ainda não está na página: começar agora ou pôr nela. */
function Meet({ sport, onBack }: { sport: Sport; onBack: () => void }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const clock = useMoveClock();
  const { label, type, invite } = SPORT[sport];
  const { color } = modalities[type];
  const kind = kindOfSport(sport);
  const size = Math.min(width - 48, 380, height * 0.42);
  const start = () => {
    chooseSport(sport);
    if (kind) router.replace({ pathname: '/corrida', params: { tipo: kind } });
    else close();
  };
  const keep = () => {
    addSport(sport);
    leaveSport();
    close();
  };
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[styles.meet, { backgroundColor: color, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.back}>
        <Tap style={styles.close} onPress={onBack} accessibilityLabel="Voltar para os esportes">
          <MaterialCommunityIcons name="chevron-left" size={32} color={colors.onColor} />
        </Tap>
      </View>
      <View style={styles.middle}>
        <View style={{ width: size, height: size }}>
          <View style={[styles.ring, { borderRadius: size / 2, borderWidth: size * 0.09 }]} />
          <MoveFigure id={DRAWINGS[sport].wide.id} color={color} size={size} clock={clock} />
        </View>
        <Text style={styles.name} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {label}
        </Text>
        {kind && <Text style={styles.hint}>{invite}</Text>}
      </View>
      <Tap style={styles.start} onPress={start}>
        {kind && <MaterialCommunityIcons name="play" size={28} color={color} />}
        <Text style={[styles.startText, { color }]}>{kind ? 'Começar' : 'Abrir'}</Text>
      </Tap>
      <Tap style={styles.keep} onPress={keep}>
        <MaterialCommunityIcons name="plus" size={22} color={colors.onColor} />
        <Text style={styles.keepText}>Pôr nos meus esportes</Text>
      </Tap>
    </Animated.View>
  );
}

/** O catálogo de esportes, aberto pelo cartão "Outro esporte". */
export default function OutroEsporteScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const mine = useMySports()?.list ?? [];
  const [sport, setSport] = useState<Sport | null>(null);
  // O voltar do Android sai primeiro do esporte.
  const onBack = useEffectEvent(() => {
    if (!sport) return false;
    setSport(null);
    return true;
  });
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => handler.remove();
  }, []);
  const pick = (s: Sport) => {
    if (!mine.includes(s)) return setSport(s);
    chooseSport(s);
    close();
  };
  if (sport) return <Meet sport={sport} onBack={() => setSport(null)} />;
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.head}>
        <Tap style={styles.close} onPress={close} accessibilityLabel="Fechar">
          <MaterialCommunityIcons name="close" size={26} color={colors.text} />
        </Tap>
        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          Outro esporte
        </Text>
      </View>
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}>
        <SportCatalog chosen={mine} onPick={pick} />
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, letterSpacing: -0.3, color: colors.text },
  list: { paddingTop: 20, paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  meet: { flex: 1, paddingHorizontal: 16, alignItems: 'center' },
  back: { alignSelf: 'flex-start', marginLeft: -8 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
  ring: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderColor: colors.onColor, opacity: 0.12 },
  name: { fontFamily: fonts.title, fontSize: 46, lineHeight: 54, letterSpacing: -0.8, color: colors.onColor, textAlign: 'center' },
  hint: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.onColor, opacity: 0.9 },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 66, minWidth: 230, paddingHorizontal: 32, borderRadius: 33, backgroundColor: colors.onColor },
  startText: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28 },
  keep: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 54, marginTop: 14, paddingHorizontal: 24, borderRadius: 27, borderWidth: 1.5, borderColor: colors.onColor },
  keepText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
}));
