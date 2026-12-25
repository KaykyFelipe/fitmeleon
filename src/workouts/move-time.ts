/** O relógio do manequim: uma volta de 14 segundos, em que cabe um número inteiro de repetições de cada tipo. Assim nada salta quando ele recomeça. */
export const CYCLE = 14_000;
const REPS = 5;
/** Movimentos longos, como o burpee e o clean, com três folhas de quadros. */
const LONG_REPS = 3;
/** Voltas do que anda em círculo, como a corrida. */
const TURNS = 16;

/** Pausa no começo e no fim da repetição, e a parte de cada fase, na fração da repetição inteira. */
const START = 0.05;
const TOP = 0.07;
const EFFORT = 0.36;
const RETURN = 1 - START - TOP - EFFORT;
/** Instante do relógio (de 0 a 1) em que a figura ainda está na primeira pose. */
export const AT_REST = START / REPS;

export type MoveKind = {
  /** Anda em círculo: segue sempre em frente. */
  loop?: boolean;
  /** Repetição mais demorada. */
  long?: boolean;
  /** Começa descendo, como o agachamento: a ida é a fase lenta. */
  down?: boolean;
};

/** Sai devagar, ganha velocidade e pousa sem parar de repente. `snap` acima de 1 adianta o meio, como quem faz força. */
function ease(x: number, snap: number): number {
  'worklet';
  const u = 1 - Math.pow(1 - x, snap);
  return u * u * (3 - 2 * u);
}

/**
 * Onde o movimento está, de 0 (começo) a 1 (fim), em um instante do relógio. A força é mais rápida e a volta é controlada,
 * com uma pausa curta em cada ponta: é o ritmo de quem treina, e não de máquina.
 */
export function moveAt(clock: number, { loop, long, down }: MoveKind): number {
  'worklet';
  if (loop) return (clock * TURNS) % 1;
  const rep = (clock * (long ? LONG_REPS : REPS)) % 1;
  const out = down ? RETURN : EFFORT;
  const back = START + out + TOP;
  if (rep < START) return 0;
  if (rep < START + out) return ease((rep - START) / out, down ? 1 : 1.25);
  if (rep < back) return 1;
  return 1 - ease((rep - back) / (1 - back), down ? 1.25 : 1);
}
