/** Contas de puxar a página para atualizar. Só contas, para dar para testar sem o app. Rodam do lado das animações. */

/** Quanto a página desce até valer. É aqui que o desenho termina. */
export const TRIGGER = 64;
/** O vão que fica aberto enquanto busca. */
export const SLOT = 54;
/** O começo do gesto não desenha nada: pode ser só o dedo pousando. */
const QUIET = 12;

/** Elástico do iPhone: a página anda cada vez menos que o dedo. `height` é a altura da tela. */
export function rubber(finger: number, height: number): number {
  'worklet';
  return finger <= 0 ? 0 : (1 - 1 / ((finger * 0.55) / height + 1)) * height;
}

/** Quanto do desenho já apareceu, de 0 a 1. */
export function drawnBy(pull: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (pull - QUIET) / (TRIGGER - QUIET)));
}

/**
 * Quanto a lista fica abaixo do lugar. `hold` é o vão, que abre e fecha com animação.
 * Quem já desceu a página (`offset`) não pode ver o texto pular quando o vão fecha: `slot` guarda o espaço até ela voltar ao topo.
 */
export function shiftOf(hold: number, slot: number, offset: number): number {
  'worklet';
  return Math.max(hold, Math.min(slot, Math.max(0, offset)));
}
