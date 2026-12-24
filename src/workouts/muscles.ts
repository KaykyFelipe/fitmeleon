/** Grupos musculares. As imagens do corpo estão em `body-art.ts`; o que o dedo toca, em `body-touch.ts`. */

export const MUSCLES = {
  chest: 'Peito',
  shoulders: 'Ombros',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  forearms: 'Antebraços',
  traps: 'Trapézio',
  back: 'Costas',
  lowerBack: 'Lombar',
  abs: 'Abdômen',
  glutes: 'Glúteos',
  quads: 'Quadríceps',
  hamstrings: 'Posterior da coxa',
  adductors: 'Adutores',
  calves: 'Panturrilhas',
} as const;

export type Muscle = keyof typeof MUSCLES;
export const MUSCLE_IDS = Object.keys(MUSCLES) as Muscle[];

export type Side = 'front' | 'back';

/** Músculos que aparecem melhor de frente. */
const FRONT: Muscle[] = ['chest', 'shoulders', 'biceps', 'forearms', 'abs', 'quads', 'adductors'];

/** O lado do corpo que mostra melhor o músculo. */
export const sideOf = (m: Muscle): Side => (FRONT.includes(m) ? 'front' : 'back');
