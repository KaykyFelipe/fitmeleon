import { Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { Mark } from '@/components/neon/folder';
import { MoveFigure, type MoveClock } from '@/components/workouts/move-figure';
import { fonts, themed, useTheme } from '@/theme';
import { SPORT, type Sport } from '@/workouts/sports';

export const CARD_RADIUS = 26;

/**
 * O manequim de cada esporte, pelo exercício do catálogo. O lado do quadro, a distância de baixo e a da direita são partes da altura do cartão.
 * `clear` é a parte da largura dele em que o texto não entra, no cartão largo.
 */
type Drawing = { id: string; size: number; bottom: number; right: number };
type Drawings = { wide: Drawing & { clear: number }; small: Drawing };
const ON_FOOT = (id: string): Drawings => ({ wide: { id, size: 0.96, bottom: 0, right: 0.02, clear: 0.72 }, small: { id, size: 0.7, bottom: 0, right: -0.03 } });
export const DRAWINGS: Record<Sport, Drawings> = {
  gym: { wide: { id: 'remada-curvada', size: 0.92, bottom: 0, right: -0.06, clear: 0.76 }, small: { id: 'remada-curvada', size: 0.68, bottom: 0, right: -0.02 } },
  crossfit: { wide: { id: 'kettlebell-swing', size: 0.96, bottom: 0, right: 0.02, clear: 0.72 }, small: { id: 'kettlebell-swing', size: 0.7, bottom: 0, right: -0.01 } },
  home: { wide: { id: 'flexao', size: 1.1, bottom: -0.14, right: -0.02, clear: 0.86 }, small: { id: 'flexao', size: 1, bottom: -0.17, right: -0.04 } },
  run: ON_FOOT('corrida'),
  walk: ON_FOOT('caminhada'),
  ride: { wide: { id: 'bicicleta-ergometrica', size: 0.92, bottom: 0.02, right: 0, clear: 0.8 }, small: { id: 'bicicleta-ergometrica', size: 0.68, bottom: 0.02, right: -0.01 } },
  hike: ON_FOOT('caminhada'),
  trail: ON_FOOT('corrida'),
};

/** O desenho grande e claro no fundo do cartão. Os esportes ao ar livre têm cada um o seu, para não se confundirem na mesma cor. */
function SportMark({ sport, size }: { sport: Sport; size: number }) {
  const { colors } = useTheme();
  if (sport !== 'ride' && sport !== 'hike' && sport !== 'trail') return <Mark modality={SPORT[sport].type} size={size} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <G stroke={colors.onColor} opacity={0.13} fill="none" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round">
        {sport === 'ride' ? (
          <>
            <Circle cx={24} cy={78} r={27} />
            <Circle cx={98} cy={78} r={27} />
          </>
        ) : (
          <Path d={sport === 'hike' ? 'M-10 112L38 30L62 70L80 42L130 112' : 'M-10 100L20 62L38 82L70 22L96 70L108 52L130 88'} />
        )}
      </G>
    </Svg>
  );
}

type Props = {
  sport: Sport;
  wide: boolean;
  height: number;
  line: string;
  clock: MoveClock;
  /** Arrumando a página: fica só o nome, afastado do botão de tirar. */
  arranging: boolean;
};

/** O que se vê no cartão de um esporte: a cor, o desenho, o manequim, o nome e uma linha. */
export function SportFace({ sport, wide, height, line, clock, arranging }: Props) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { label, type } = SPORT[sport];
  const { color } = modalities[type];
  const at = DRAWINGS[sport][wide ? 'wide' : 'small'];
  const side = height * at.size;
  const right = height * at.right;
  const size = Math.round(wide ? Math.max(20, Math.min(34, height * 0.14)) : Math.max(15, Math.min(20, height * 0.13)));
  return (
    <View style={[styles.card, { height, backgroundColor: color }]}>
      <View style={[styles.mark, { right: wide ? -30 : -height * 0.1, top: -height * 0.06 }]}>
        <SportMark sport={sport} size={height * 1.08} />
      </View>
      <View style={[styles.figure, { right, bottom: height * at.bottom }]}>
        <MoveFigure id={at.id} color={color} size={side} clock={clock} />
      </View>
      <View style={[wide ? styles.wide : styles.small, arranging && styles.apart]}>
        <Text style={[styles.name, { fontSize: size, lineHeight: size * 1.2 }]} numberOfLines={wide ? 1 : 2} maxFontSizeMultiplier={1.15}>
          {label}
        </Text>
        {!arranging && (
          // Vazia enquanto carrega: o nome não muda de lugar quando ela chega.
          <Text
            style={[wide ? styles.line : styles.note, wide && { marginRight: side * DRAWINGS[sport].wide.clear + right }]} numberOfLines={2} maxFontSizeMultiplier={1.15}>
            {line || ' '}
          </Text>
        )}
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: CARD_RADIUS, overflow: 'hidden', boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.4)' },
  mark: { position: 'absolute' },
  figure: { position: 'absolute' },
  /** O nome fica em cima: embaixo passam as anilhas e os pés do manequim. */
  wide: { position: 'absolute', left: 20, right: 0, top: 18, gap: 4 },
  small: { position: 'absolute', left: 15, right: 10, top: 13, gap: 2 },
  apart: { left: 26 },
  name: { fontFamily: fonts.title, letterSpacing: -0.3, color: colors.onColor },
  line: { fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 19, color: colors.onColor, opacity: 0.88 },
  note: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.onColor, opacity: 0.88 },
}));
