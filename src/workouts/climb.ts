/**
 * Elevação da corrida pela altura do GPS (docs/especificacao.md, "Iniciar ao ar livre"). Lógica pura, em metros.
 * A altura erra mais que o lugar no chão e passeia vários metros mesmo no plano. Por isso ela é suavizada, e só conta a subida bem maior que o erro.
 */

/** Altura de um ponto e o erro que o celular informa, ou `null` se ele não informa. */
export type Height = { m: number; error: number | null };

export type Climb = {
  /** Subidas já fechadas por uma descida. */
  up: number;
  /** De onde sai a próxima subida: o ponto mais baixo desde a última. */
  low: number | null;
  /** O ponto mais alto da subida em andamento. */
  top: number | null;
  /** Altura suavizada. */
  soft: number | null;
  /** Altura × metros andados, para a média, e os metros em que havia altura. */
  sum: number;
  meters: number;
};

/** Erro acima disso não serve nem para suavizar. */
const MAX_ERROR_M = 20;
/** Só é subida o que passa de tantas vezes o erro, entre um mínimo e um máximo. Sem saber o erro, vale 4 m. Os valores saíram de corridas simuladas, no plano e com morros. */
const TIMES = 2.5;
const [MIN_RISE_M, MAX_RISE_M] = [3, 15];
const USUAL_ERROR_M = 4;
/** Antes disso, a média seria a altura da porta de casa. */
const MIN_M = 50;

export const newClimb = (): Climb => ({ up: 0, low: null, top: null, soft: null, sum: 0, meters: 0 });

/** O Android manda zero quando não sabe a altura ou o erro dela, e o iPhone manda erro negativo. */
export function heightOf(m: number | null, error: number | null): Height | null {
  if (m === null || !Number.isFinite(m) || m === 0) return null;
  if (error !== null && (error < 0 || error > MAX_ERROR_M)) return null;
  return { m, error: error || null };
}

/** Junta um passo de `step` metros que terminou na altura `m`. `reach`: em quantos metros a altura é suavizada. */
export function climb(c: Climb, m: number, error: number | null, step: number, reach: number): Climb {
  const soft = c.soft === null ? m : c.soft + (m - c.soft) * (1 - Math.exp(-step / reach));
  const next = { ...c, soft, sum: c.sum + m * step, meters: c.meters + step };
  const rise = Math.min(MAX_RISE_M, Math.max(MIN_RISE_M, TIMES * (error ?? USUAL_ERROR_M)));
  if (c.top !== null) {
    // Só uma descida de verdade fecha a subida: um degrau no meio dela não.
    if (c.top - soft < rise) return { ...next, top: Math.max(c.top, soft) };
    return { ...next, up: c.up + c.top - (c.low ?? c.top), low: soft, top: null };
  }
  const low = Math.min(c.low ?? soft, soft);
  return { ...next, low, top: soft - low >= rise ? soft : null };
}

const gained = ({ up, low, top }: Climb) => up + (top !== null && low !== null ? top - low : 0);

/** Depois de uma pausa, a altura começa de novo: quem subiu de elevador ou de carro não subiu correndo. */
export const level = (c: Climb): Climb => ({ ...c, up: gained(c), low: null, top: null, soft: null });

/**
 * Quanto a pessoa subiu e a altura média do caminho, acima do nível do mar. `null` se faltou altura em mais da metade dele.
 * `sea`: quanto a altura do GPS passa da do mar naquela região, ou `null` quando o celular não sabe.
 */
export function elevationOf(c: Climb, distanceM: number, sea: number | null): { gain: number; mean: number } | null {
  if (c.meters < MIN_M || c.meters < distanceM / 2) return null;
  // `|| 0`: arredondar pode dar zero negativo.
  return { gain: Math.round(gained(c)), mean: Math.round(c.sum / c.meters - (sea ?? 0)) || 0 };
}
