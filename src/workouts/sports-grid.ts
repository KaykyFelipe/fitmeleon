/** Onde fica cada cartão da página dos esportes (docs/especificacao.md, seção 3). Lógica pura: só contas. */

export type Slot = { x: number; y: number; width: number; height: number };
type Grid = { slots: Slot[]; /** O lugar de "Outro esporte"; `null` quando a pessoa está arrumando a página. */ more: Slot | null; height: number };

export const GAP = 10;
/** Alturas do cartão grande, dos pequenos e de "Outro esporte" quando sobra uma linha só para ele: da menor à preferida. */
const BIG = [176, 236] as const;
const SMALL = [140, 172] as const;
const ROW = 84;
/** Com um esporte só, o cartão ocupa quase a tela toda. */
const ALONE = 420;
/** Arrumando, tudo encolhe até caber: arrastar para fora da tela não daria para ver onde solta. */
const TIGHT = 64;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** `room` é a altura livre entre o título e a barra. Quando não cabe nem no menor tamanho, a página rola. */
export function sportGrid(count: number, width: number, room: number, arranging = false): Grid {
  const tiles = count - 1 + (arranging ? 0 : 1);
  const rows = Math.floor(tiles / 2);
  const odd = tiles % 2 === 1;
  // Arrumando, um cartão sem par continua na metade dele; "Outro esporte" sem par toma a linha.
  const halves = rows + (odd && arranging ? 1 : 0);
  const wide = odd && !arranging;
  const free = room - (wide ? ROW + GAP : 0) - halves * GAP;
  const prefer = BIG[1] + halves * SMALL[1];
  const k = Math.min(1, free / prefer);
  const big = Math.floor(count === 1 ? clamp(free, BIG[1], ALONE) : arranging ? Math.max(TIGHT, BIG[1] * k) : clamp(BIG[1] * k, ...BIG));
  const small = Math.floor(arranging ? Math.max(TIGHT, SMALL[1] * k) : clamp(SMALL[1] * k, ...SMALL));
  const half = (width - GAP) / 2;
  const at = (i: number): Slot =>
    i === 0 ? { x: 0, y: 0, width, height: big } : { x: ((i - 1) % 2) * (half + GAP), y: big + GAP + Math.floor((i - 1) / 2) * (small + GAP), width: half, height: small };
  const slots = Array.from({ length: count }, (_, i) => at(i));
  if (arranging) return { slots, more: null, height: big + halves * (small + GAP) };
  const own = at(count);
  const more = wide ? { ...own, x: 0, width, height: ROW } : own;
  return { slots, more, height: more.y + more.height };
}

/** Em que lugar o cartão está, pelo meio dele. Entre dois, vale o mais perto. Roda também na tarefa da tela, a cada quadro do gesto. */
export function slotAt(slots: Slot[], x: number, y: number): number {
  'worklet';
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const dx = Math.max(s.x - x, 0, x - s.x - s.width);
    const dy = Math.max(s.y - y, 0, y - s.y - s.height);
    if (dx * dx + dy * dy < least) {
      least = dx * dx + dy * dy;
      best = i;
    }
  }
  return best;
}
