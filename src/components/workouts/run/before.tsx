import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Linking, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HAS_MAP, LiveMap } from '@/components/map/run-map';
import { Chameleon } from '@/components/onboarding/chameleon';
import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { Toggle } from '@/components/toggle';
import { Light } from '@/components/training/light';
import type { Point } from '@/lib/geo';
import type { GpsAccess } from '@/lib/gps';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import type { Signal } from '@/workouts/run';
import { RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import { SignalBars } from './signal';

const RINGS = [158, 208, 260];

/** Onda que sai do olho do camaleão enquanto ele procura o sinal. Com o GPS pronto, os anéis param. */
function Ring({ size, index, color, searching }: { size: number; index: number; color: string; searching: boolean }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce || !searching) p.set(withTiming(0, { duration: 200 }));
    else p.set(withDelay(index * 220, withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true)));
  }, [index, p, reduce, searching]);
  const still = [0.75, 0.34, 0.16][index];
  const style = useAnimatedStyle(() => ({ opacity: still * (1 - p.get() * 0.7), transform: [{ scale: 1 + p.get() * 0.05 }] }));
  return <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: color, borderWidth: 3 - index * 0.75 }, style]} />;
}

type Words = { title: string; text: string; button: string };
const settings = 'Abrir os ajustes';
const accessWords = (word: string): Record<Exclude<GpsAccess, 'granted'>, Words> => ({
  ask: { title: 'Preciso do GPS', text: `É ele que mede a distância e desenha o percurso. O app só usa enquanto a ${word} está gravando, e o percurso só aparece para outras pessoas se você postar.`, button: 'Permitir o GPS' },
  blocked: { title: 'GPS bloqueado', text: `Libere a localização do Fitmeleon nos ajustes do celular para gravar a ${word}.`, button: settings },
  approximate: { title: 'Falta a localização exata', text: 'Com a aproximada, o erro passa de um quilômetro. Ligue "Localização exata" para o Fitmeleon.', button: Platform.OS === 'android' ? 'Permitir a exata' : settings },
  off: { title: 'Localização desligada', text: `Ligue a localização do celular para gravar a ${word}.`, button: settings },
});
const SIGNAL: Record<Signal, { title: string; text: string }> = {
  searching: { title: 'Procurando o GPS', text: 'Fique em lugar aberto por alguns segundos' },
  weak: { title: 'Sinal fraco', text: 'Longe de prédios altos ele melhora' },
  good: { title: 'GPS pronto', text: 'Sinal bom' },
  strong: { title: 'GPS pronto', text: 'Sinal forte' },
};

function openSettings(access: GpsAccess) {
  if (Platform.OS === 'android' && access === 'off') Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() => Linking.openSettings());
  else Linking.openSettings().catch(() => {});
}

type Props = {
  kind: RunKind;
  access: GpsAccess | null;
  signal: Signal;
  /** Onde a pessoa está, quando o GPS já respondeu. */
  here: Point | null;
  accuracy: number | null;
  vibrate: boolean;
  color: string;
  busy: boolean;
  message: string | null;
  onVibrate: (on: boolean) => void;
  onAsk: () => void;
  onBattery: () => void;
  onStart: () => void;
  /** Volta para a escolha do tipo. */
  onBack: () => void;
};

/** Antes de sair: o camaleão procura o sinal. Quando o GPS acha a pessoa, o mapa toma a tela, com ela no meio. */
export function Before({ kind, access, signal, here, accuracy, vibrate, color, busy, message, onVibrate, onAsk, onBattery, onStart, onBack }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const light = lift(color, 0.42);
  // Em celular baixo, o camaleão encolhe para as opções aparecerem sem rolar.
  const scale = Math.max(0.55, Math.min(1, (useWindowDimensions().height - 180) / 600));
  const { label, word } = RUN_KINDS[kind];
  const missing = access === null || access === 'granted' ? null : accessWords(word)[access];
  const searching = !missing && signal === 'searching';
  const { title, text } = missing ?? SIGNAL[signal];
  const icon: IconName = missing ? 'crosshairs-gps' : 'play';
  const canAsk = access === 'ask' || (access === 'approximate' && Platform.OS === 'android');

  const [sheet, setSheet] = useState(300);
  const onMap = HAS_MAP && !missing && here !== null;

  const status = (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <Text style={[styles.big, onMap && styles.bigOnMap]}>{title}</Text>
      <View style={styles.line}>
        {!missing && <SignalBars signal={signal} color={light} />}
        <Text style={styles.text}>
          {text}
          {!missing && signal !== 'searching' && accuracy !== null && `, precisão de ${Math.round(accuracy)} m`}
        </Text>
      </View>
    </View>
  );
  const option = !missing && (
    <View style={styles.option}>
      <MaterialCommunityIcons name="vibrate" size={25} color={light} />
      <View style={styles.flex}>
        <Text style={styles.optionTitle}>Vibrar a cada km</Text>
        <Text style={styles.optionText}>Um toque longo no bolso</Text>
      </View>
      <Toggle color={color} value={vibrate} onValueChange={onVibrate} accessibilityLabel="Vibrar a cada quilômetro" />
    </View>
  );
  const footer = (
    <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
      {message && (
        <Text style={styles.message} accessibilityRole="alert">
          {message}
        </Text>
      )}
      {!missing && Platform.OS !== 'web' && (
        <Tap style={styles.hint} onPress={onBattery} accessibilityHint="Explica como funciona">
          <MaterialCommunityIcons name="cellphone-lock" size={19} color={light} />
          <Text style={styles.hintText}>Pode apagar a tela: a {word} continua</Text>
          <MaterialCommunityIcons name="information-outline" size={17} color={colors.textSecondary} />
        </Tap>
      )}
      <Tap
        style={[styles.start, { backgroundColor: color }, (busy || access === null) && styles.off]}
        disabled={busy || access === null}
        onPress={() => (!missing ? onStart() : canAsk ? onAsk() : access && openSettings(access))}>
        <MaterialCommunityIcons name={icon} size={29} color={colors.onColor} />
        <Text style={styles.startText}>{missing?.button ?? 'Começar'}</Text>
      </Tap>
    </View>
  );

  return (
    <View style={styles.screen}>
      {onMap ? <LiveMap segments={[]} color={color} here={here} top={insets.top + 60} bottom={sheet} label="Mapa de onde você está" /> : <Light color={color} />}
      <View style={[styles.head, { paddingTop: insets.top + 8 }]}>
        <Tap style={[styles.close, onMap && styles.glass]} onPress={onBack} accessibilityLabel="Trocar o tipo">
          <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
        </Tap>
        <Text style={[styles.title, onMap && styles.titleOnMap]} accessibilityRole="header">
          {label}
        </Text>
      </View>
      {onMap ? (
        <View style={styles.sheet} onLayout={(e) => setSheet(Math.round(e.nativeEvent.layout.height))}>
          <View style={styles.sheetContent}>
            {status}
            {option}
          </View>
          {footer}
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={{ ...styles.radar, height: 264 * scale }}>
              {RINGS.map((size, i) => (
                <Ring key={size} size={size * scale} index={i} color={color} searching={searching} />
              ))}
              <Chameleon size={112 * scale} color={color} look={searching ? { x: -0.6, y: -0.8 } : { x: 0.35, y: -0.9 }} background={colors.skyDeep} />
            </View>
            {status}
            {option}
          </ScrollView>
          {footer}
        </>
      )}
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  head: { ...column, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 6 },
  close: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.title, fontSize: 21, lineHeight: 28, color: colors.text },
  glass: { backgroundColor: colors.smoke },
  titleOnMap: { overflow: 'hidden', borderRadius: 19, paddingHorizontal: 15, backgroundColor: colors.smoke, fontSize: 18, lineHeight: 38 },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 18, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, borderColor: colors.skyLine, backgroundColor: colors.background,
  },
  sheetContent: { ...column, paddingHorizontal: 16, paddingBottom: 6, gap: 14 },
  content: { ...column, flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 20 },
  radar: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  status: { alignItems: 'center', gap: 4 },
  big: { fontFamily: fonts.title, fontSize: 27, lineHeight: 34, color: colors.text, textAlign: 'center' },
  bigOnMap: { fontSize: 22, lineHeight: 28 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 },
  text: { flexShrink: 1, fontFamily: fonts.body, fontSize: 14.5, lineHeight: 21, color: colors.sky, textAlign: 'center' },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22, borderWidth: 1, borderColor: colors.skyLine,
    backgroundColor: colors.skyCard,
  },
  optionTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15.5, lineHeight: 21, color: colors.text },
  optionText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.sky },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 6, gap: 6 },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.danger, textAlign: 'center' },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: MIN_TOUCH },
  hintText: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.sky },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 76, borderRadius: 38, paddingHorizontal: 20 },
  startText: { fontFamily: fonts.title, fontSize: 23, lineHeight: 30, color: colors.onColor },
  off: { opacity: 0.5 },
}));
