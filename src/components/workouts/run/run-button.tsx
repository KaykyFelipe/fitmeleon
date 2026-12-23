import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Tap } from '@/components/tap';
import { formatDuration } from '@/lib/format';
import { useNow } from '@/lib/now';
import { colors, fonts, mix } from '@/theme';
import { activeMs, isPaused, kmText } from '@/workouts/run';
import type { Run } from '@/workouts/run-store';

const HEIGHT = 72;
/** Desenhada para 358 de largura e encostada na direita: ela termina no botão redondo. */
const LINE = 'M186 80 C196 44 216 34 236 44 S268 58 284 40 S306 34 330 36';

/** Corrida livre: sempre embaixo das fichas. Com uma corrida aberta, mostra como ela está e volta para ela. */
export function RunButton({ run, color, width, onPress }: { run: Run | null; color: string; width: number; onPress: () => void }) {
  const id = useSvgId('corrida');
  const paused = run !== null && isPaused(run.session);
  const now = useNow(run && !paused ? 1000 : null);
  const title = !run ? 'Iniciar corrida' : paused ? 'Corrida pausada' : 'Corrida gravando';
  const text = run ? `${kmText(run.session.distanceM)} km em ${formatDuration(Math.floor(activeMs(run.session, now) / 1000))}` : 'Corrida livre';
  return (
    <Tap style={[styles.button, { borderColor: color }]} onPress={onPress} accessibilityLabel={`${title}. ${text}`}>
      <Svg width={width} height={HEIGHT} viewBox={`${358 - width} 0 ${width} ${HEIGHT}`} style={StyleSheet.absoluteFill} fill="none" strokeLinecap="round">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0.2">
            <Stop offset="0" stopColor={mix(color, colors.background, 0.78)} />
            <Stop offset="1" stopColor={mix(color, colors.background, 0.6)} />
          </LinearGradient>
        </Defs>
        <Rect x={358 - width} width={width} height={HEIGHT} fill={`url(#${id})`} />
        <Path d={LINE} stroke={color} strokeOpacity={0.22} strokeWidth={16} />
        <Path d={LINE} stroke={color} strokeOpacity={0.5} strokeWidth={7} />
        <Path d={LINE} stroke={mix(color, '#ffffff', 0.55)} strokeWidth={2.5} />
      </Svg>
      <View style={styles.words}>
        <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {text}
        </Text>
      </View>
      <View style={[styles.play, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={run ? 'arrow-right' : 'play'} size={26} color={colors.onColor} />
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', height: HEIGHT, marginTop: 14, borderRadius: HEIGHT / 2, borderWidth: 1.5, overflow: 'hidden', backgroundColor: colors.card },
  words: { flex: 1, paddingLeft: 22 },
  title: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: '#d3e3ff', fontVariant: ['tabular-nums'] },
  play: { width: 52, height: 52, borderRadius: 26, marginRight: 8.5, alignItems: 'center', justifyContent: 'center' },
});
