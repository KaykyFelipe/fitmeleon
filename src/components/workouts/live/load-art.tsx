import { Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { fonts, type PostType, themed, useTheme } from '@/theme';
import { BAR_KG, platesFor } from '@/workouts/live';

/** Cada peso tem a sua cor, como na academia. A menor é cinza. */
const PLATE: Record<number, { of?: PostType; height: number }> = {
  20: { of: 'gym', height: 62 },
  15: { of: 'meal', height: 56 },
  10: { of: 'run', height: 50 },
  5: { of: 'home', height: 40 },
  2.5: { of: 'crossfit', height: 32 },
  1.25: { height: 26 },
};
const STEEL = '#8b9097';

/** Um lado da barra. Cada anilha entra deslizando de fora para dentro. */
function Side({ plates, left }: { plates: number[]; left: boolean }) {
  const { colors, modalities } = useTheme();
  const paint = ({ of }: { of?: PostType }) => (of ? modalities[of].color : colors.textSecondary);
  const styles = useStyles();
  const reduce = useReduceMotion();
  // Muita carga: as anilhas ficam mais finas para caber na barra.
  const width = Math.min(14, 92 / plates.length - 3);
  const Enter = left ? FadeInLeft : FadeInRight;
  return (
    <View style={[styles.side, left && styles.left]}>
      <View style={styles.collar} />
      {plates.map((p, i) => (
        <Animated.View
          key={`${i}-${p}`}
          entering={reduce ? undefined : Enter.springify().damping(14).delay(i * 45)}
          style={[styles.plate, { width: p >= 10 ? width : width * 0.75, height: PLATE[p].height, backgroundColor: paint(PLATE[p]) }]}>
          {p >= 10 && width >= 13 && <Text style={styles.plateText}>{p}</Text>}
        </Animated.View>
      ))}
    </View>
  );
}

function barText(kg: number): string {
  const { plates, left } = platesFor(kg);
  if (kg < BAR_KG) return `Menos que uma barra de ${BAR_KG} kg`;
  if (plates.length === 0 && left === 0) return `Só a barra de ${BAR_KG} kg`;
  const parts = [...plates, ...(left > 0 ? [left] : [])].map((p) => formatNumber(p));
  return `Barra de ${BAR_KG} kg e, de cada lado, ${parts.join(' + ')} kg`;
}

/** As anilhas de cada lado, contando uma barra de 20 kg. Sem altura para o desenho, só o texto. */
export function Barbell({ kg, art }: { kg: number; art: boolean }) {
  const styles = useStyles();
  const { plates } = platesFor(kg);
  return (
    <View style={styles.box}>
      {art && (
        <View style={styles.art}>
          <View style={styles.bar} />
          <Side plates={plates} left />
          <View style={styles.grip} />
          <Side plates={plates} left={false} />
        </View>
      )}
      <Text style={styles.text}>{barText(kg)}</Text>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { alignItems: 'center', gap: 2, paddingBottom: 10 },
  art: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', height: 66 },
  bar: { position: 'absolute', left: 0, right: 0, top: 30, height: 6, borderRadius: 3, backgroundColor: STEEL },
  grip: { width: '34%' },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 3 },
  left: { flexDirection: 'row-reverse' },
  collar: { width: 6, height: 18, borderRadius: 2, backgroundColor: '#c9cdd2' },
  plate: { borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  plateText: { fontFamily: fonts.title, fontSize: 9, color: colors.onColor },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center' },
}));
