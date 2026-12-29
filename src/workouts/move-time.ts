/** O relógio do manequim: uma volta de 14 segundos, em que cabe um número inteiro de repetições de cada tipo. Assim nada salta quando ele recomeça. */
export const CYCLE = 14_000;
const REPS = 5;
/** Movimentos longos, como o burpee e o clean, com três folhas de quadros. */
const LONG_REPS = 3;

/** Pausa no começo e no fim da repetição, e a parte de cada fase, na fração da repetição inteira. */
const START = 0.05;
const TOP = 0.07;
const EFFORT = 0.36;
const RETURN = 1 - START - TOP - EFFORT;
/** Instante do relógio (de 0 a 1) em que a figura ainda está na primeira pose. */
export const AT_REST = START / REPS;

export type MoveKind = {
  /** Anda em círculo, como a corrida: segue sempre em frente e dá esse tanto de voltas, sempre inteiras. */
  turns?: number;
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
export function moveAt(clock: number, { turns, long, down }: MoveKind): number {
  'worklet';
  if (turns) return (clock * turns) % 1;
  const rep = (clock * (long ? LONG_REPS : REPS)) % 1;
  const out = down ? RETURN : EFFORT;
  const back = START + out + TOP;
  if (rep < START) return 0;
  if (rep < START + out) return ease((rep - START) / out, down ? 1 : 1.25);
  if (rep < back) return 1;
  return 1 - ease((rep - back) / (1 - back), down ? 1.25 : 1);
}

/**
 * O quadro de um gesto de esporte, que tem o próprio ritmo: `pace` diz qual mostrar em cada passo de uma volta, um caractere por passo,
 * de '0' em diante. `progress`: de 0 a 1 dentro da volta.
 */
export function paceAt(progress: number, pace: string): number {
  'worklet';
  return pace.charCodeAt(Math.min(pace.length - 1, Math.floor(progress * pace.length))) - 48;
}

/** Passos da linha do tempo pronta, por segundo. */
const RATE = 60;

/**
 * A mesma conta de `moveAt`, pronta para o manequim do Android, que troca de quadro sem o JavaScript: um caractere para cada passo
 * de uma repetição (ou de uma volta), de '0' em diante. `frames`: quantos quadros há, contando todas as folhas.
 */
export function moveFrames(frames: number, kind: MoveKind): string {
  const { turns, long } = kind;
  const reps = turns ?? (long ? LONG_REPS : REPS);
  const steps = Math.round((CYCLE / reps / 1000) * RATE);
  return Array.from({ length: steps }, (_, i) => {
    const p = moveAt(i / steps / reps, kind);
    return String.fromCharCode(48 + (turns ? Math.floor(p * frames) % frames : Math.round(p * (frames - 1))));
  }).join('');
}
