import type { Frame } from '@/components/hold/lift';

/** De onde a pasta tocada saiu, para a tela da ficha continuar o movimento do mesmo lugar. */
let from: (Frame & { id: string }) | null = null;

export const launch = (id: string, frame: Frame) => {
  from = { id, ...frame };
};

/** Vale uma vez: abrir a ficha por outro caminho não usa um lugar antigo. */
export function landing(id: string): Frame | null {
  const frame = from?.id === id ? from : null;
  from = null;
  return frame;
}
