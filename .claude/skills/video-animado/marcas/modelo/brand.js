// Marca nova: troque as cores, as fontes, o mascote e os ícones. Leia a identidade do projeto antes de preencher.
import { h } from './base.js';
export const C = { bg: '#101216', card: '#191c22', border: '#2c313a', line: '#23272f', text: '#ffffff', sub: '#a6adb8', a: '#ffd23f', b: '#ff5d73', c: '#4cc9f0', d: '#7bd88f' };
/** Uma linha por peso usado. Se a fonte não carregar, o render para e avisa. */
export const FONTES = ['700 20px Titulo', '400 20px Texto', '600 20px Texto', '20px Mao'];
export const ABAS = ['home-variant', 'magnify', 'plus-circle-outline', 'chart-bar', 'account-outline'];
export const ACAO = C.a;
/** Marca d'água das pastas e dos cartões: o símbolo da marca em SVG. */
export const EMBLEMA = { viewBox: '0 0 100 100', svg: '<circle cx="50" cy="50" r="46"/>' };
/** Mascote ou símbolo com vida: devolva { el, set } e deixe `set` mudar o que se mexe (olho, cor, abertura). */
export function mascote({ size = 200, color = C.a, bg = C.bg } = {}) {
  const el = h(`<svg class="abs" width="${size}" height="${size}" viewBox="0 0 100 100" style="overflow:visible"><circle class="c" cx="50" cy="50" r="46"/><ellipse class="e" cx="50" cy="46" rx="22" ry="22"/><circle class="c p" cx="50" cy="46" r="9"/></svg>`);
  const set = ({ color, bg, x, y, open } = {}) => { if (color) el.querySelectorAll('.c').forEach((n) => n.setAttribute('fill', color)); if (bg) el.querySelector('.e').setAttribute('fill', bg); if (open != null) { el.querySelector('.e').setAttribute('ry', 22 * open); el.querySelector('.p').setAttribute('r', 9 * Math.min(1, open * 1.3)); } if (x != null) { el.querySelector('.p').setAttribute('cx', 50 + x * 9); el.querySelector('.p').setAttribute('cy', 46 + (y ?? 0) * 9); } };
  set({ color, bg, x: 0, y: 0, open: 1 }); return { el, set };
}
