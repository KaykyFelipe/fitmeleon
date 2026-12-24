/** Cores da especificação (docs/especificacao.md, seção 5), nos dois modos. As telas pedem as do modo atual com `useTheme` ou `themed`. */
const dark = {
  background: '#0b0c0d',
  card: '#16181a',
  cardBorder: '#2a2d30',
  divider: '#22252a',
  text: '#ffffff',
  textSecondary: '#a4a9ae',
  /** Texto de apoio que ainda pede leitura, entre o principal e o secundário. */
  soft: '#c9ccd1',
  placeholder: '#7b8188',
  icon: '#8b9198',
  /** Texto e ícone sobre botões coloridos. */
  onColor: '#0b0c0d',
  /** Tinta do que é claro nos dois modos: as folhas da ficha e a chama. */
  ink: '#0b0c0d',
  logoGreen: '#1fa85a',
  /** Verde das ações gerais (botão +, aba ativa). É o mesmo verde de Casa. */
  action: '#3ecb74',
  /** Excluir e bloquear; erro escrito na tela; e os avisos de atenção, do mais quente ao mais claro. */
  danger: '#ff7a6b',
  alert: '#ff5140',
  warm: '#ff9d2e',
  gold: '#ffd35c',
  /** Tubo de neon apagado. Só desenho: o contraste é baixo demais para informar algo. */
  glass: '#2b2f35',
  /** Contorno de controle desligado, que ainda precisa ser visto. */
  glassStrong: '#6b727b',

  /** Folha, caixa de diálogo e calendário: ficam por cima do cartão. */
  raised: '#1a1c20',
  line: '#34383d',
  /** Fundo rebaixado, atrás de um desenho pequeno. */
  well: '#0f1112',
  /** Rosto sem foto. */
  face: '#1c1f23',
  /** Post que se solta da lista, linha entre posts, fio entre comentários e post apertado. */
  lifted: '#131518',
  rowLine: '#2b2f34',
  thread: '#3a3e44',
  pressed: '#121416',

  /** Treino ao vivo: cartões com um fundo de roxo. */
  panel: '#131218',
  panelLine: '#2c2640',
  pad: '#1b1922',
  key: '#2a2734',
  lilac: '#b9b3c9',

  /** Corrida: os mesmos papéis, com um fundo de azul. */
  skyDeep: '#0b1524',
  skyCard: '#12161d',
  skyHigh: '#1a222d',
  skyTrack: '#1d2733',
  skyLine: '#26344a',
  sky: '#c6d0de',

  /** Véu por cima de qualquer fundo: botão discreto, opção escolhida, trilho de barra. */
  veil: 'rgba(255, 255, 255, 0.09)',
  /** Contorno do que é de vidro. */
  hairline: 'rgba(255, 255, 255, 0.22)',
  /** Fundo atrás de folha e diálogo; e o mais leve, atrás do menu e do campo aberto. */
  backdrop: 'rgba(9, 10, 11, 0.82)',
  shade: 'rgba(5, 6, 7, 0.6)',
  /** Botão e faixa por cima do mapa. */
  smoke: 'rgba(11, 12, 13, 0.84)',
};

export type Colors = typeof dark;

const light: Colors = {
  background: '#ffffff',
  card: '#f4f5f7',
  cardBorder: '#dce0e5',
  divider: '#e6e9ed',
  text: '#101214',
  textSecondary: '#59616a',
  soft: '#3c434b',
  placeholder: '#6c747d',
  icon: '#666e77',
  onColor: '#ffffff',
  ink: '#0b0c0d',
  logoGreen: '#1fa85a',
  action: '#12803d',
  danger: '#c8301f',
  alert: '#c8301f',
  warm: '#b35700',
  gold: '#8a6800',
  glass: '#d5dae0',
  glassStrong: '#818993',

  raised: '#ffffff',
  line: '#d3d8de',
  well: '#e9ecef',
  face: '#eceef1',
  lifted: '#ffffff',
  rowLine: '#e3e6ea',
  thread: '#cdd3d9',
  pressed: '#f4f5f7',

  panel: '#f7f5fb',
  panelLine: '#dfd8f0',
  pad: '#e9e6f0',
  key: '#ffffff',
  lilac: '#5d5570',

  skyDeep: '#e8f0fc',
  skyCard: '#f2f6fc',
  skyHigh: '#e3ebf7',
  skyTrack: '#d5e0ef',
  skyLine: '#cad8ec',
  sky: '#414d5e',

  veil: 'rgba(16, 18, 20, 0.07)',
  hairline: 'rgba(16, 18, 20, 0.14)',
  backdrop: 'rgba(16, 18, 20, 0.5)',
  shade: 'rgba(16, 18, 20, 0.34)',
  smoke: 'rgba(255, 255, 255, 0.9)',
};

export const PALETTES = { dark, light };

/** Mistura duas cores em hexadecimal. `amount` é quanto entra da segunda, de 0 a 1. */
export function mix(from: string, to: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount).toString(16).padStart(2, '0')).join('')}`;
}
