import type { Muscle, Side } from './muscles';

// Gerado junto com as imagens de assets/body. Não mude à mão.
type Art = { shape: number; relief: number; muscles: Partial<Record<Muscle, number>> };

/** O manequim em pé: a forma, a luz com a sombra e a mancha de cada músculo. */
export const BODY_ART: Record<Side, Art> = {
  front: {
    shape: require('@/assets/body/front-shape.webp'),
    relief: require('@/assets/body/front-relief.webp'),
    muscles: {
      chest: require('@/assets/body/front-chest.webp'),
      shoulders: require('@/assets/body/front-shoulders.webp'),
      triceps: require('@/assets/body/front-triceps.webp'),
      biceps: require('@/assets/body/front-biceps.webp'),
      forearms: require('@/assets/body/front-forearms.webp'),
      traps: require('@/assets/body/front-traps.webp'),
      back: require('@/assets/body/front-back.webp'),
      abs: require('@/assets/body/front-abs.webp'),
      quads: require('@/assets/body/front-quads.webp'),
      hamstrings: require('@/assets/body/front-hamstrings.webp'),
      adductors: require('@/assets/body/front-adductors.webp'),
      calves: require('@/assets/body/front-calves.webp'),
    },
  },
  back: {
    shape: require('@/assets/body/back-shape.webp'),
    relief: require('@/assets/body/back-relief.webp'),
    muscles: {
      shoulders: require('@/assets/body/back-shoulders.webp'),
      triceps: require('@/assets/body/back-triceps.webp'),
      forearms: require('@/assets/body/back-forearms.webp'),
      traps: require('@/assets/body/back-traps.webp'),
      back: require('@/assets/body/back-back.webp'),
      lowerBack: require('@/assets/body/back-lowerBack.webp'),
      abs: require('@/assets/body/back-abs.webp'),
      glutes: require('@/assets/body/back-glutes.webp'),
      quads: require('@/assets/body/back-quads.webp'),
      hamstrings: require('@/assets/body/back-hamstrings.webp'),
      adductors: require('@/assets/body/back-adductors.webp'),
      calves: require('@/assets/body/back-calves.webp'),
    },
  },
};

/** O manequim virando de frente para costas, em 13 quadros, cinco por linha. */
export const BODY_TURN = { source: require('@/assets/body/turn.webp') as number, frames: 13, columns: 5, rows: 3 };
