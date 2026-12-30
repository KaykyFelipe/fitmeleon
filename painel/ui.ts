import { BADGE_NAME, type Badge } from '../src/profile/badge.ts';

export type Child = Node | string | number | null | false | undefined;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Tudo entra como texto, nunca como HTML: o nome das pessoas é escrito por elas. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else if (v !== undefined && v !== false) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.filter((c): c is Node | string | number => c !== null && c !== false && c !== undefined).map((c) => (c instanceof Node ? c : String(c))));
  return el;
}

const SVG = 'http://www.w3.org/2000/svg';
function drawing(attrs: Record<string, string>, paths: Record<string, string>[]) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  Object.entries(attrs).forEach(([k, v]) => svg.setAttribute(k, v));
  for (const p of paths) {
    const path = document.createElementNS(SVG, 'path');
    Object.entries(p).forEach(([k, v]) => path.setAttribute(k, v));
    svg.append(path);
  }
  return svg;
}

const ICONS = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 4.4a3.5 3.5 0 0 1 0 6.2M18 14.8c2 .7 3.2 2.5 3.5 5.2',
  flag: 'M5 21V4.5M5 5c4.5-2.5 9.5 2.5 14 0v9.5c-4.5 2.5-9.5-2.5-14 0',
  plans: 'M12 3.5 14.6 9l6 .8-4.4 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.4 9.8l6-.8z',
  log: 'M12 7.5V12l3 2M12 20.5a8.5 8.5 0 1 0-8.2-6.2M3.5 19v-4.8h4.8',
  spark: 'M10.5 4.5 12.4 10l5.6 2-5.6 2-1.9 5.5L8.6 14 3 12l5.6-2zM18.5 3.5v4M16.5 5.5h4',
  pulse: 'M3 12.5h4l2.5-7 4.5 13 2.6-6H21',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  check: 'M5 12.5 10 17.5 19.5 7',
  alert: 'M12 8.5v5M12 16.8v.1M12 3.5 21.5 20h-19z',
  close: 'M6 6l12 12M18 6 6 18',
  again: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4M20 4.5v4.9h-4.9',
  out: 'M14 4.5h4.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H14M10 8l-4 4 4 4M6.5 12H15',
} as const;
export type Icon = keyof typeof ICONS;
export const icon = (name: Icon) => drawing({ class: 'icone', 'aria-hidden': 'true' }, [{ d: ICONS[name] }]);

const LOOK: Partial<Record<Badge, { fill: string; check: string; edge?: string }>> = { owner: { fill: '#141416', check: '#ffc94d', edge: '#f2b53c' }, pro: { fill: '#ff7d1f', check: '#fff' } };
/** O mesmo selo do app, em cor chapada. */
export function seal(badge: Badge) {
  const at = (i: number, r: number) => `${(12 + Math.cos((i * Math.PI) / 12 - Math.PI / 2) * r).toFixed(2)} ${(12 + Math.sin((i * Math.PI) / 12 - Math.PI / 2) * r).toFixed(2)}`;
  const look = LOOK[badge] ?? { fill: '#3d8bff', check: '#fff' };
  return drawing({ class: 'selo', role: 'img', 'aria-label': BADGE_NAME[badge] }, [
    { d: `M${at(-1, 9.6)} ${Array.from({ length: 12 }, (_, i) => `Q${at(i * 2, 12.9)} ${at(i * 2 + 1, 9.6)}`).join(' ')} Z`, fill: look.fill, stroke: look.edge ?? 'none', 'stroke-width': '1.5' },
    { d: 'M7.7 12.4 L10.7 15.3 L16.4 9.2', stroke: look.check, 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' },
  ]);
}

/** A foto da pessoa ou a inicial dela. */
export function face(name: string, photo: string | null, big = false) {
  const box = h('span', { class: big ? 'rosto grande' : 'rosto', 'aria-hidden': 'true' }, [...name.trim()][0]?.toUpperCase() ?? '?');
  if (photo) box.append(h('img', { src: photo, alt: '', loading: 'lazy', error: (e) => (e.target as HTMLElement).remove() }));
  return box;
}

const notice = document.getElementById('aviso')!;
let quiet = 0;
export function say(message: string) {
  notice.textContent = message;
  clearTimeout(quiet);
  quiet = window.setTimeout(() => (notice.textContent = ''), 4000);
}

export const n = (v: number) => v.toLocaleString('pt-BR');
export const day = (d: Date | null) => (d ? d.toLocaleDateString('pt-BR') : '');
export const dayTime = (d: Date | null) => (d ? d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const short = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? '');
