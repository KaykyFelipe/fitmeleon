import { StyleSheet, View } from 'react-native';

import { MoveFigure, sportFigure, type MoveClock } from '@/components/workouts/move-figure';
import { useReduceMotion } from '@/lib/motion';
import type { SportId } from '@/workouts/more-sports';
import { SPORT_ART } from '@/workouts/sport-art';

type Props = {
  id: SportId;
  color: string;
  /** O espaço em que o desenho precisa caber. */
  width: number;
  height: number;
  /** Sem ele, o boneco fica parado no instante que mais explica o gesto. */
  clock?: MoveClock;
};

/** O boneco de um esporte, do maior tamanho que cabe: no meio e com os pés embaixo. Quem está deitado, como na natação, fica no meio da altura. */
export function SportFigure({ id, color, width, height, clock }: Props) {
  const reduce = useReduceMotion();
  const moving = clock && !reduce ? clock : undefined;
  const { box, stillBox } = SPORT_ART[id]();
  const [x, y, w, h] = moving ? box : stillBox;
  const size = Math.floor(Math.min(width / w, height / h));
  const spare = height - h * size;
  return (
    <View style={{ width, height }}>
      <View style={[styles.figure, { left: width / 2 - (x + w / 2) * size, top: spare / (w > h ? 2 : 1) - y * size }]}>
        <MoveFigure id={sportFigure(id)} color={color} size={size} clock={moving} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ figure: { position: 'absolute' } });
