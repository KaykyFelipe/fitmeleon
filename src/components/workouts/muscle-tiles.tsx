import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Tap } from '@/components/tap';
import { fonts, mix, themed, useTheme } from '@/theme';
import { BODY, BODY_HEAD, BODY_REST, MUSCLES, type Muscle, type Side } from '@/workouts/muscles';

/** Que parte do corpo cada quadro mostra: o lado, o meio e a largura do recorte. */
type Crop = { side: Side; x: number; y: number; size: number };
const TILES: { muscle: Muscle; name?: string; crop: Crop }[] = [
  { muscle: 'chest', crop: { side: 'front', x: 100, y: 98, size: 112 } },
  { muscle: 'back', crop: { side: 'back', x: 100, y: 112, size: 122 } },
  { muscle: 'shoulders', crop: { side: 'front', x: 100, y: 80, size: 124 } },
  { muscle: 'biceps', crop: { side: 'front', x: 142, y: 116, size: 80 } },
  { muscle: 'triceps', crop: { side: 'back', x: 142, y: 116, size: 80 } },
  { muscle: 'quads', crop: { side: 'front', x: 100, y: 236, size: 118 } },
  { muscle: 'hamstrings', name: 'Posterior', crop: { side: 'back', x: 100, y: 244, size: 118 } },
  { muscle: 'glutes', crop: { side: 'back', x: 100, y: 198, size: 112 } },
  { muscle: 'calves', name: 'Panturrilha', crop: { side: 'back', x: 100, y: 322, size: 112 } },
  { muscle: 'abs', crop: { side: 'front', x: 100, y: 156, size: 112 } },
];
const PER_ROW = 5;
const GAP = 7;
const MIRROR = 'matrix(-1 0 0 1 200 0)';
/** O corpo inteiro em um traço só: dez quadros na tela não pesam. */
const WHOLE: Record<Side, string> = {
  front: `${Object.values(BODY.front).join('')}${BODY_REST}`,
  back: `${Object.values(BODY.back).join('')}${BODY_REST}`,
};

type TileProps = { muscle: Muscle; name: string; crop: Crop; width: number; color: string; selected: boolean; faded: boolean; onPress: () => void };

function Tile({ muscle, name, crop, width, color, selected, faded, onPress }: TileProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { side, x, y, size } = crop;
  const height = Math.round(width * 0.94);
  const part = BODY[side][muscle];
  const rest = selected ? mix(color, colors.background, 0.66) : colors.glass;
  return (
    <Tap onPress={onPress} accessibilityRole="radio" aria-checked={selected} accessibilityLabel={MUSCLES[muscle]}>
      <View style={[styles.tile, { width, borderColor: selected ? color : colors.cardBorder, backgroundColor: selected ? mix(color, colors.background, 0.86) : colors.card }, faded && styles.faded]}>
        <View style={[styles.picture, { height }]}>
          <Svg width={width} height={height} viewBox={`${x - size / 2} ${y - (size * 0.94) / 2} ${size} ${size * 0.94}`}>
            <Path d={BODY_HEAD} fill={rest} />
            <Path d={WHOLE[side]} fill={rest} />
            <Path d={WHOLE[side]} fill={rest} transform={MIRROR} />
            <Path d={part} fill={color} />
            <Path d={part} fill={color} transform={MIRROR} />
          </Svg>
        </View>
        <Text style={[styles.name, width < 60 && styles.small, selected && { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.1}>
          {name}
        </Text>
      </View>
    </Tap>
  );
}

/** Escolher o músculo pelo desenho: cada quadro é um recorte do corpo com ele aceso. Em cima, tronco e braços; embaixo, pernas e abdômen. */
export function MuscleTiles({ value, width, color, onChange }: { value: Muscle | null; width: number; color: string; onChange: (m: Muscle | null) => void }) {
  const styles = useStyles();
  const each = Math.floor((width - GAP * (PER_ROW - 1)) / PER_ROW);
  return (
    <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Músculo">
      {TILES.map((t) => (
        <Tile
          key={t.muscle} muscle={t.muscle} name={t.name ?? MUSCLES[t.muscle]} crop={t.crop} width={each} color={color} selected={value === t.muscle} faded={value !== null && value !== t.muscle}
          onPress={() => onChange(value === t.muscle ? null : t.muscle)}
        />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { borderRadius: 16, borderWidth: 1.5, overflow: 'hidden', alignItems: 'center', paddingBottom: 6 },
  faded: { opacity: 0.55 },
  picture: { overflow: 'hidden' },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 11, lineHeight: 16, letterSpacing: -0.3, color: colors.textSecondary },
  small: { fontSize: 9.5, letterSpacing: -0.4 },
}));
