/** Bi-set e drop-set (docs/especificacao.md, seção 3). As mesmas marcas valem no treino ao vivo, na ficha e no histórico. Lógica pura. */

/** `joined`: feito junto com o exercício de cima, sem descanso no meio. */
type Joined = { joined?: boolean };
/** `drop`: baixou a carga e seguiu. É a mesma série da linha de cima. */
type Drop = { drop?: boolean };

export const MAX_TOGETHER = 3;
export const MAX_DROPS = 4;

/** A lista em blocos, pelo lugar de cada um: um exercício sozinho ou os que se fazem juntos. */
export function blocksOf(list: Joined[]): number[][] {
  const blocks: number[][] = [];
  list.forEach((e, i) => {
    if (e.joined && blocks.length > 0) blocks[blocks.length - 1].push(i);
    else blocks.push([i]);
  });
  return blocks;
}

/** Uma cópia da lista com `put` no lugar de `cut` itens. */
export const spliced = <T>(list: T[], at: number, cut: number, ...put: T[]): T[] => [...list.slice(0, at), ...put, ...list.slice(at + cut)];

/** Em que bloco o exercício está. */
export const blockAt = (list: Joined[], i: number): number => blocksOf(list).findIndex((b) => b.includes(i));

/** Monta a lista de novo pelos blocos: só o primeiro de cada um fica sem a marca. */
export const fromBlocks = <T extends Joined>(list: T[], blocks: number[][]): T[] =>
  blocks.flatMap((b) => b.map((i, k) => (Boolean(list[i].joined) === k > 0 ? list[i] : { ...list[i], joined: k > 0 })));

/** Dois blocos cabem em um só. */
export const canJoin = (a: number[] | undefined, b: number[] | undefined): boolean => Boolean(a && b && a !== b && a.length + b.length <= MAX_TOGETHER);

export const comboName = (size: number) => (size > 2 ? 'Tri-set' : 'Bi-set');

/** As linhas em séries: cada uma com as cargas baixadas nela. */
export function seriesOf<T extends Drop>(rows: T[]): T[][] {
  const series: T[][] = [];
  for (const row of rows) {
    if (row.drop && series.length > 0) series[series.length - 1].push(row);
    else series.push([row]);
  }
  return series;
}

/** Drop-set não é série nova. */
export const countSeries = (rows: Drop[]): number => rows.filter((r) => !r.drop).length;

/** Em que série a linha está, e quantas vezes a carga já baixou até ela. Zero é a própria série. */
export function seriesAt(rows: Drop[], row: number): { series: number; drop: number } {
  const all = seriesOf(rows.map((r, i) => ({ drop: r.drop, i })));
  const series = all.findIndex((s) => s.some((r) => r.i === row));
  return { series, drop: series < 0 ? 0 : all[series].findIndex((r) => r.i === row) };
}
