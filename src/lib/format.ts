/** Formatação para a tela. O banco guarda metros e segundos; a formatação fica no app. */

export function formatDistance(meters: number | null): string {
  if (meters == null) return '—';
  return `${(meters / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km`;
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
  const [weekday, day] = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).split(', ');
  return `${weekday[0].toUpperCase()}${weekday.slice(1).replace('-feira', '')}, ${day}`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
}
