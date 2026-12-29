/**
 * Formatação para a tela. O banco guarda metros e segundos; a formatação fica no app.
 *
 * Nada aqui usa `toLocaleString`, `toLocaleDateString` nem `localeCompare`: no Android, cada chamada dessas monta um formatador
 * do sistema, e uma lista com dezenas delas trava a tela. O texto que sai é o mesmo.
 */

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** "1.234,5": ponto no milhar, vírgula no decimal, com até `max` casas e pelo menos `min`. */
export function formatNumber(n: number, max = 3, min = 0): string {
  if (!Number.isFinite(n)) return String(n);
  const size = Math.abs(n);
  // Pelo texto do número: multiplicar por 100 erra a última casa, e 1,005 viraria 1.
  const rounded = size < 1e-6 ? 0 : Number(`${Math.round(Number(`${size}e${max}`))}e-${max}`);
  const [whole, part = ''] = rounded.toFixed(max).split('.');
  const decimals = part.replace(/0+$/, '').padEnd(min, '0');
  return `${n < 0 && rounded > 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, '.')}${decimals && `,${decimals}`}`;
}

/** Ordem de textos que já estão prontos para comparar: datas do banco, letras, nomes sem acento. */
export const inOrder = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** "26 de dezembro", ou "26 de dezembro de 2026". */
export const formatDay = (date: Date, year = false) => `${date.getDate()} de ${MONTHS[date.getMonth()]}${year ? ` de ${date.getFullYear()}` : ''}`;

/** "mar 2024". */
export const formatMonth = (date: Date) => `${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;

export function formatDistance(meters: number | null): string {
  if (meters == null) return '—';
  return `${formatNumber(meters / 1000, 2, 2)} km`;
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  return h > 0 ? `${h}:${mm}:${String(sec).padStart(2, '0')}` : `${mm}:${String(sec).padStart(2, '0')}`;
}

/** Ritmo em min/km. */
export function formatPace(meters: number | null, seconds: number): string {
  if (!meters || meters < 10) return '—';
  const secPerKm = seconds / (meters / 1000);
  return `${formatDuration(secPerKm)} /km`;
}

/** "Quarta, 23 de dezembro" */
export function formatLongDay(date: Date): string {
  const weekday = WEEKDAYS[date.getDay()]!;
  return `${weekday[0]!.toUpperCase()}${weekday.slice(1)}, ${formatDay(date)}`;
}

/** "sáb., 26 de dez." */
export function formatDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  return `${WEEKDAYS[date.getDay()]!.slice(0, 3)}., ${day} de ${MONTHS[date.getMonth()]!.slice(0, 3)}.`;
}
