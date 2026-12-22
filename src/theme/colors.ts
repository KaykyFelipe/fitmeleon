/** Cores da especificação (docs/especificacao.md, seção 5). */
export const colors = {
  background: '#0b0c0d',
  card: '#16181a',
  cardBorder: '#2a2d30',
  divider: '#22252a',
  text: '#ffffff',
  textSecondary: '#a4a9ae',
  /** Texto sobre botões coloridos. */
  onColor: '#0b0c0d',
  logoGreen: '#1fa85a',
  /** Verde das ações gerais (botão +, aba ativa). É o mesmo verde de Casa. */
  action: '#3ecb74',
  /** Tubo de neon apagado. Só desenho: o contraste é baixo demais para informar algo. */
  glass: '#2b2f35',
  /** Contorno de controle desligado, que ainda precisa ser visto. */
  glassStrong: '#6b727b',
} as const;

/** Mistura duas cores em hexadecimal. `amount` é quanto entra da segunda, de 0 a 1. */
export function mix(from: string, to: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount).toString(16).padStart(2, '0')).join('')}`;
}

/** Miolo claro do tubo aceso. */
export const core = (color: string) => mix(color, '#ffffff', 0.86);
