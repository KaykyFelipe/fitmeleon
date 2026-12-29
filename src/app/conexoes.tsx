import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HevySheet, workoutsText } from '@/components/connections/hevy-sheet';
import { PhoneCard, usePhoneLink } from '@/components/connections/phone-card';
import { Wires } from '@/components/connections/wires';
import type { IconName } from '@/components/onboarding/controls';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { fonts, SPRING, themed, useTheme } from '@/theme';
import { useHevy } from '@/workouts/hevy-store';

const LOGO = { dark: require('../../assets/brand/fitmeleon-halter.png'), light: require('../../assets/brand/fitmeleon-halter-claro.png') };
const SIDE = 16;
const MAX = 480;
const GAP = 11;
/** Alturas dos cabos, a partir do pé do cartão do celular. */
const HUB = 112;
const HUB_TOP = 52;
const TILES = 266;

type TileProps = { name: string; icon: IconName; color: string; on: boolean; note: string; width: number; onPress?: () => void };

function AppTile({ name, icon, color, on, note, width, onPress }: TileProps) {
  const { colors, dark } = useTheme();
  const styles = useStyles();
  return (
    <Tap
      style={[styles.tile, { width }, on && { borderColor: color }, on && dark && { boxShadow: `0 0 22px -8px ${color}` }]} onPress={onPress} disabled={!onPress}
      accessibilityLabel={`${name}. ${note}`}>
      <View style={[styles.icon, on && { borderColor: color }]}>
        <MaterialCommunityIcons name={icon} size={27} color={on ? color : colors.icon} />
      </View>
      <Text style={styles.name} maxFontSizeMultiplier={1.15}>
        {name}
      </Text>
      <View style={styles.note}>
        {on && <MaterialCommunityIcons name="check" size={15} color={colors.textSecondary} />}
        <Text style={[styles.noteText, onPress && !on && { color: colors.action }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
          {note}
        </Text>
      </View>
    </Tap>
  );
}

/** De onde vêm os dados da pessoa: o celular em cima, os outros aplicativos embaixo, tudo ligado ao camaleão por cabos de neon. */
export default function Connections() {
  const { modalities, dark } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const width = Math.min(useWindowDimensions().width, MAX) - SIDE * 2;
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const phone = usePhoneLink(user?.uid);
  const hevy = useHevy(user?.uid);
  const [open, setOpen] = useState(false);

  const count = hevy.ids?.size ?? 0;
  const lit = Number(phone.on) + Number(count > 0);
  const pop = useSharedValue(1);
  const before = useRef(lit);
  useEffect(() => {
    // A luz leva este tempo para chegar ao camaleão.
    if (lit > before.current && !reduce) pop.set(withDelay(480, withSequence(withTiming(1.13, { duration: 180 }), withSpring(1, SPRING))));
    before.current = lit;
  }, [lit, pop, reduce]);
  const hub = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));

  const tile = (width - GAP * 2) / 3;
  const middle = width / 2;
  const cable = (i: number) => {
    const from = tile / 2 + i * (tile + GAP);
    const to = middle + (i - 1) * 26;
    return `M${from} ${TILES}C${from} ${TILES - 58} ${to} ${TILES - 38} ${to} ${HUB_TOP + HUB - (i === 1 ? 20 : 18)}`;
  };
  const { run, gym, meal } = modalities;
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Conexões" fallback="/" />
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]} showsVerticalScrollIndicator={false}>
        <PhoneCard uid={user?.uid} phone={phone} />
        <View style={{ height: TILES }}>
          <Wires
            width={width} height={TILES}
            wires={[
              { path: `M${middle} 0V${HUB_TOP + 22}`, color: phone.color, on: phone.on },
              { path: cable(0), color: meal.color, on: false },
              { path: cable(1), color: run.color, on: false },
              { path: cable(2), color: gym.color, on: count > 0 },
            ]}
          />
          <Animated.View style={[styles.hub, { left: middle - HUB / 2 }, hub]} aria-hidden>
            <Image source={dark ? LOGO.dark : LOGO.light} style={styles.logo} contentFit="contain" />
          </Animated.View>
        </View>
        <View style={styles.tiles}>
          <AppTile name="Strava" icon="run-fast" color={meal.color} on={false} note="Em breve" width={tile} />
          <AppTile name="Garmin" icon="watch-variant" color={run.color} on={false} note="Em breve" width={tile} />
          <AppTile name="Hevy" icon="dumbbell" color={gym.color} on={count > 0} note={count > 0 ? workoutsText(count) : 'Importar'} width={tile} onPress={() => setOpen(true)} />
        </View>
      </ScrollView>
      {open && (
        <HevySheet hevy={hevy} history={activities.status === 'ready' ? activities.value : []} onDone={() => setOpen(false)} onClose={() => setOpen(false)} />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  page: { width: '100%', maxWidth: MAX, alignSelf: 'center', paddingHorizontal: SIDE, paddingTop: 8 },
  hub: { position: 'absolute', top: HUB_TOP, width: HUB, height: HUB },
  logo: { width: HUB, height: HUB },
  tiles: { flexDirection: 'row', gap: GAP },
  tile: { minHeight: 156, alignItems: 'center', paddingTop: 18, paddingBottom: 14, paddingHorizontal: 6, borderRadius: 24, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card },
  icon: { width: 54, height: 54, borderRadius: 27, borderWidth: 2.5, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 12, fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  note: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 7 },
  noteText: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
