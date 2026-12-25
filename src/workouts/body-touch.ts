// Caminhos com extensão: os testes rodam no Node.
import { BODY_TOUCH, type TouchMap } from './body-map-data.ts';
import type { Muscle, Side } from './muscles.ts';

/** Largura do manequim em pé, em partes da altura. */
export const { ratio: BODY_RATIO } = BODY_TOUCH;

/** O músculo em um ponto do desenho, de 0 a 1 nos dois sentidos. O mapa já tem folga em volta dos músculos finos. */
export function muscleAt(side: Side, x: number, y: number): Muscle | null {
  const map: TouchMap = BODY_TOUCH[side];
  const row = map.rows[Math.floor(y * map.rows.length)];
  const letter = row?.[Math.floor(x * row.length)];
  return (letter && map.letters[letter]) || null;
}

/** Onde a linha do nome encosta no músculo, do lado esquerdo ou direito de quem olha. */
export const anchorOf = (side: Side, muscle: Muscle, left: boolean): [number, number] | undefined => BODY_TOUCH[side].anchors[muscle]?.[left ? 0 : 1];
