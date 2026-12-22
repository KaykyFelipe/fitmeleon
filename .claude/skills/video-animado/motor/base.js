// Base genérica: tempo, cenas, matemática e texto. Não depende de marca nenhuma.
import cfg from './video.config.js';
export const CFG = cfg, W = cfg.largura, H = cfg.altura;
/** Duração de uma batida e de um compasso (4 batidas), em segundos. */
export const BATIDA = 60 / cfg.bpm, COMPASSO = 4 * BATIDA;
export const glyphs = await (await fetch('assets/MaterialCommunityIcons.json')).json();
export const h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
export const ic = (n, size = 24, color = 'currentColor', extra = '') => `<i class="mdi" style="font-size:${size}px;color:${color};${extra}">&#x${glyphs[n].toString(16)};</i>`;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ph = (t, a, b) => clamp((t - a) / (b - a));
export const eo = (p) => 1 - (1 - p) ** 3;
export const eio = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
export const back = (p, s = 1.7) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const br = (n) => Math.round(n).toLocaleString('pt-BR');
export const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join(''); };

/** Texto quebrado em letras, para cada letra se mexer. */
export const chars = (s, style = '') => s.split('\n').map((l) => `<div class="ln" style="white-space:nowrap">${[...l].map((c) => `<span class="ch" style="${style}">${c}</span>`).join('')}</div>`).join('');

/** Tempo do vídeo: cena com linha do tempo própria. */
export const scenes = [];
export function scene(name, start, end, build) { scenes.push({ name, start, end, build }); }
/** Trechos em que o movimento não aparece na medição (máscara, traço, 3D): pede desfoque completo entre a e b (tempo do vídeo). */
export const rapidos = []; export const rapido = (a, b) => rapidos.push([a, b]);
/** Momentos com som, em tempo do vídeo. `node eventos.js` lista tudo para usar na trilha. */
export const eventos = []; export const evento = (nome, T) => { eventos.push({ nome, t: +T.toFixed(4) }); return T; };

let uid = 0; export const id = (p) => `${p}${++uid}`;
export const blink = (t, at) => at.reduce((o, a) => Math.min(o, t > a && t < a + 0.22 ? Math.abs((t - a - 0.09) / 0.13) : 1), 1);

/** Uma repetição por batida (0,5 s) ou por `per`. */
export const rep = (t, per = 1) => { const p = (((t / per) % 1) + 1) % 1; const u = p < 0.5 ? p * 2 : 2 - p * 2; return u * u * (3 - 2 * u); };

