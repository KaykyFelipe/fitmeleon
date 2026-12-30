/** Faz a mesma coisa com cada item, no máximo `most` por vez, e devolve na ordem. Dez fotos abertas de uma vez não cabem na memória do celular. */
export async function inTurn<T, R>(list: readonly T[], most: number, run: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const done: R[] = new Array(list.length);
  let next = 0;
  const work = async () => {
    while (next < list.length) {
      const i = next;
      next += 1;
      try {
        done[i] = await run(list[i], i);
      } catch (error) {
        // Uma que falha para a fila: o resto não vai adiantar.
        next = list.length;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(most, list.length) }, work));
  return done;
}
