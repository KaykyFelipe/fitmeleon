/** Decide quando a rolagem recolhe ou devolve a navegação. Só contas, para dar para testar sem o app. */

export type ScrollTrack = {
  hidden: boolean;
  /** Ponto mais longe no sentido atual; é dele que se mede a virada. Vazio até o primeiro aviso da página. */
  edge: number | null;
};

/** Perto do topo a navegação está sempre inteira. */
const TOP = 8;
/** Quanto rolar para baixo até recolher, e para cima até voltar. Menos que isso é dedo tremendo. */
const HIDE_AFTER = 24;
const SHOW_AFTER = 16;

export const START: ScrollTrack = { hidden: false, edge: null };

/** `y` é a posição da rolagem e `max`, a última posição possível da página. */
export function nextTrack({ hidden, edge }: ScrollTrack, y: number, max: number): ScrollTrack {
  // O efeito elástico passa do começo e do fim da página. Preso aos limites, ele não conta como movimento.
  const at = Math.min(Math.max(y, 0), Math.max(max, 0));
  if (at <= TOP) return { hidden: false, edge: at };
  if (edge === null) return { hidden, edge: at };
  if (hidden) return edge - at >= SHOW_AFTER ? { hidden: false, edge: at } : { hidden, edge: Math.max(edge, at) };
  return at - edge >= HIDE_AFTER ? { hidden: true, edge: at } : { hidden, edge: Math.min(edge, at) };
}
