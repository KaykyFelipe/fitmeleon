import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Tail } from '@/components/neon';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** O camaleão do Curtir, em linhas, num quadro de 23 por 17. */
const TAIL = 'M19.2 10.8 C21.6 13.2 21.8 18.6 18.4 19.6 C15.8 20.3 14.7 17.4 16.6 16.8 C17.5 16.6 18.1 17.3 17.8 18';
const BODY =
  'M19.3 11.2 C17.6 14.9 13.4 15.9 9.6 15 C7.4 14.5 4.4 14.3 2.8 13.2 C2.2 12.8 2 12.2 2.3 11.6 C3.4 9.2 5.4 7 9 4.4 C9.2 5.6 9.7 6.3 10.5 6.6 C14.6 5.6 18.6 7.4 19.3 11.2';
const LEGS = 'M8.6 14.8 L8 18.4 M12.6 15.4 L12.2 18.4';
const EYE = 'M7.4 8.3 C9.3 8.3 9.3 11.1 7.4 11.1 C5.5 11.1 5.5 8.3 7.4 8.3';
const SCALE = 7;
const WIDTH = 23 * SCALE;
const HEIGHT = 17 * SCALE;
/** Aumenta o desenho e o traz para o canto do quadro. Só há coordenadas absolutas, em pares. */
const big = (path: string) => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${((Number(x) - 0.5) * SCALE).toFixed(1)} ${((Number(y) - 3.6) * SCALE).toFixed(1)}`);
const ALL = big(`${TAIL} ${BODY} ${LEGS}`);
const ONLY_TAIL = big(TAIL);
const ONLY_EYE = big(EYE);

const DRAW_MS = 1400;
const DRAW = Easing.bezier(0.45, 0, 0.2, 1);

type Props = {
  /** `hidden`: as cores correm pelo corpo e somem, só o olho fica aceso. `waiting`: apagado, com a cor só começando pela cauda. */
  mode: 'hidden' | 'waiting';
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
};

/** O lugar dos posts que não aparecem: o camaleão ainda sem cor ou camuflado. */
export function Camouflage({ mode, title, text, action }: Props) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const hidden = mode === 'hidden';
  const whole = useSharedValue(1);
  const drawn = useSharedValue(reduce ? 1 : 0);
  const gray = useSharedValue(reduce || !hidden ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    drawn.set(withDelay(200, withTiming(1, { duration: DRAW_MS, easing: DRAW })));
    if (hidden) gray.set(withDelay(200 + DRAW_MS + 300, withTiming(1, { duration: 900 })));
  }, [drawn, gray, hidden, reduce]);
  const paint = [modalities.home, modalities.run, modalities.gym, modalities.crossfit, modalities.meal].map((m) => m.color);
  const line = { width: WIDTH, height: HEIGHT, slim: true, colors: paint, from: [0, 0], to: [WIDTH, 0], style: styles.layer } as const;
  return (
    <View style={styles.box}>
      <View style={styles.pet}>
        {hidden ? (
          <>
            <Tail {...line} path={ALL} drawn={drawn} tint={{ color: colors.glass, shown: gray }} />
            <Tail {...line} path={ONLY_EYE} drawn={drawn} />
          </>
        ) : (
          <>
            <Tail {...line} path={`${ALL} ${ONLY_EYE}`} drawn={whole} tint={{ color: colors.glass, shown: gray }} />
            <Tail {...line} path={ONLY_TAIL} drawn={drawn} />
          </>
        )}
      </View>
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        {text && <Text style={styles.text}>{text}</Text>}
      </View>
      {action && (
        <Tap style={styles.button} onPress={action.onPress}>
          <Text style={styles.label}>{action.label}</Text>
        </Tap>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { alignItems: 'center', gap: 16, paddingTop: 28, paddingBottom: 24, paddingHorizontal: 12 },
  pet: { width: WIDTH, height: HEIGHT },
  layer: { position: 'absolute', left: 0, top: 0 },
  words: { alignItems: 'center', gap: 4 },
  title: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  button: { minHeight: MIN_TOUCH, paddingHorizontal: 24, borderRadius: 22, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
}));
