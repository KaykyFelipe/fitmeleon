/** O trecho do vídeo que vai para o post, em segundos. Lógica pura, usada também dentro das animações. */

/** O maior e o menor trecho de um post. */
export const MAX_VIDEO_S = 30;
export const MIN_VIDEO_S = 1;
/** Vídeo comprido não cabe inteiro na faixa: ela mostra este tanto de cada vez e corre para os lados. */
const SPAN_S = 45;

export type Trim = { start: number; end: number };
/** O trecho e o segundo que está na ponta esquerda da faixa. */
export type Strip = Trim & { from: number };

export const spanOf = (duration: number) => Math.min(Math.max(duration, 0.1), SPAN_S);
export const firstTrim = (duration: number): Trim => ({ start: 0, end: Math.min(duration, MAX_VIDEO_S) });

/** A faixa corre junto quando a pessoa leva o trecho até a ponta dela. */
function follow({ start, end, from }: Strip, duration: number, span: number, lead: 'start' | 'end'): Strip {
  'worklet';
  const least = lead === 'end' ? Math.max(from, end - span) : from;
  const most = lead === 'start' ? Math.min(least, start) : least;
  return { start, end, from: Math.max(0, Math.min(duration - span, most)) };
}

export function moveStart(strip: Strip, by: number, duration: number, span: number): Strip {
  'worklet';
  const start = Math.max(0, strip.end - MAX_VIDEO_S, Math.min(strip.end - Math.min(MIN_VIDEO_S, duration), strip.start + by));
  return follow({ ...strip, start }, duration, span, 'start');
}
export function moveEnd(strip: Strip, by: number, duration: number, span: number): Strip {
  'worklet';
  const end = Math.min(duration, strip.start + MAX_VIDEO_S, Math.max(strip.start + Math.min(MIN_VIDEO_S, duration), strip.end + by));
  return follow({ ...strip, end }, duration, span, 'end');
}
/** Leva o trecho inteiro, sem mudar o tamanho. */
export function moveBoth(strip: Strip, by: number, duration: number, span: number): Strip {
  'worklet';
  const long = strip.end - strip.start;
  const start = Math.max(0, Math.min(duration - long, strip.start + by));
  return follow({ ...strip, start, end: start + long }, duration, span, by > 0 ? 'end' : 'start');
}
/** Corre a faixa sem mexer no trecho. */
export function scrollStrip(strip: Strip, by: number, duration: number, span: number): Strip {
  'worklet';
  return { ...strip, from: Math.max(0, Math.min(duration - span, strip.from + by)) };
}

/** "0:07", "1:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
