/** Contas do menu lateral. Só contas, para dar para testar sem o app. Rodam do lado das animações. */

/** Um peteleco, em pontos por segundo, decide sozinho. */
const FLICK = 450;

/** Onde o menu está, de 0 a 1, com o dedo tendo andado `dragged`. Depois de aberto, ele resiste. */
export function drawerAt(from: number, dragged: number, width: number): number {
  'worklet';
  const at = from + dragged / width;
  return at <= 0 ? 0 : at > 1 ? 1 + (at - 1) * 0.12 : at;
}

/** Fica aberto quando o dedo solta? */
export function staysOpen(at: number, velocity: number): boolean {
  'worklet';
  if (velocity >= FLICK) return true;
  return velocity > -FLICK && at > 0.5;
}
