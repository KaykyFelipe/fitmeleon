// Marca Fitmeleon: cores, camaleão, boneco, corpo, chama e folhas (iguais aos do app).
import { h, id } from './base.js';
import { MOVES, SEGMENT, figureFrame, moveBox } from './gen/figure.js';
import { BODY, BODY_BOX, BODY_HEAD, BODY_REST, MUSCLE_IDS } from './gen/muscles.js';
export const C = { bg: '#0b0c0d', card: '#16181a', border: '#2a2d30', line: '#22252a', text: '#ffffff', sub: '#a4a9ae', green: '#3ecb74', blue: '#3d8bff', red: '#ff5140', purple: '#a071ff', orange: '#ff9d2e', logo: '#1fa85a' };
export const FONTES = ['500 20px SG', '600 20px SG', '700 20px SG', '400 20px Inter', '500 20px Inter', '600 20px Inter', '20px Hand'];
/** Ícones da barra inferior do celular. */
export const ABAS = ['home-variant', 'dumbbell', 'food-apple-outline', 'chart-bar', 'account-outline'];
export const ACAO = C.green;
const LEAF_L = 'M325 292 A176 176 0 0 1 501 467 V608 A176 174 0 0 1 325 435 Z';
const LEAF_R = 'M699 292 A176 176 0 0 0 523 467 V608 A176 174 0 0 0 699 435 Z';
const TAIL = 'M404 434 C398 430 401 420 410 421 C424 424 421 445 402 446 C382 446 376 420 390 408 C410 390 450 398 455 434 C460 480 462 520 506 590';
const SMILE = 'M518 550 C580 554 628 530 663 490';
/** Desenho do camaleão em caminhos SVG, para pintar em canvas. Olho em (620, 415). */
export const TRACOS = { folhas: [LEAF_L, LEAF_R], cauda: TAIL, boca: SMILE };
/** Marca d'água das pastas. */
export const EMBLEMA = { viewBox: '317 285 390 330', svg: `<path d="${LEAF_L}"/><path d="${LEAF_R}"/>` };
/** O camaleão do ícone. set({color, bg, x, y, open, r}) */
export function chameleon({ size = 400, color = C.green, bg = C.bg, plates = false, style = '' } = {}) {
  const vb = plates ? [100, 280, 824, 464] : [317, 285, 390, 330];
  const el = h(`<svg class="abs" width="${size}" height="${size * vb[3] / vb[2]}" viewBox="${vb.join(' ')}" style="overflow:visible;${style}">
    ${plates ? `<g class="pl" fill="#fff"><rect class="p1" x="206" y="292" width="88" height="440"/><rect class="p2" x="123" y="411" width="53" height="202"/></g><g class="pr" fill="#fff"><rect class="p1" x="730" y="292" width="88" height="440"/><rect class="p2" x="848" y="411" width="53" height="202"/></g>` : ''}
    <g class="ll"><path class="c" d="${LEAF_L}"/><path class="b" d="${TAIL}" stroke-width="18" stroke-linecap="round" fill="none"/></g>
    <g class="lr"><path class="c" d="${LEAF_R}"/><path class="b" d="${SMILE}" stroke-width="18" stroke-linecap="round" fill="none"/>
    <ellipse class="e" cx="620" cy="415" rx="51" ry="51"/><circle class="c p" cx="629" cy="406" r="24"/></g></svg>`);
  const q = (s) => [...el.querySelectorAll(s)];
  const cs = q('.c'), bs = q('.b'), e = el.querySelector('.e'), p = el.querySelector('.p');
  const api = { el, set({ color, bg, x, y, open, r = 24 } = {}) {
    if (color) cs.forEach((n) => n.setAttribute('fill', color));
    if (bg) { bs.forEach((n) => n.setAttribute('stroke', bg)); e.setAttribute('fill', bg); }
    if (open != null) { e.setAttribute('ry', 51 * open); p.setAttribute('r', r * Math.min(1, open * 1.3)); }
    if (x != null) { p.setAttribute('cx', 620 + x * 22); p.setAttribute('cy', 415 + (y ?? 0) * 22); }
  } };
  api.set({ color, bg, x: 0.4, y: -0.4, open: 1 });
  return api;
}
/** Boneco do app. */
const LIT = { chest: 20, waist: 20, hip: 22, shoulder: 14, upper: 11, fore: 9, thigh: 13, shin: 12 };
export function figure(move, load, muscle, color, { w = 200, ht = 200, near = '#868c94', far = '#565b61', arm = '#6a7078', prop = '#3a3f44', weight = '#fff', hole = 'rgba(11,12,13,.4)', shape: custom, box: cb, style = '' } = {}) {
  const shape = custom ?? MOVES[move], seg = SEGMENT[muscle], box = cb ?? moveBox(move);
  const onArm = ['shoulder', 'upper', 'fore'].includes(seg);
  const L = (k, c, sw) => `<path class="${k}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const wt = (k) => load === 'none' ? '' : load === 'dumbbell' ? `<path class="${k}" stroke="${weight}" stroke-width="5" stroke-linecap="round" fill="none"/>` : load === 'ball' ? `<circle class="${k}" r="9" fill="${weight}"/>` : `<g class="${k}"><circle r="14" fill="${hole}" stroke="${weight}" stroke-width="3"/><circle r="3.5" fill="${weight}"/></g>`;
  const el = h(`<svg width="${w}" height="${ht}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" style="display:block;overflow:visible;${style}">
   ${shape.prop ? `<path d="${shape.prop}" stroke="${prop}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` : ''}
   ${shape.cable ? L('cable', arm, 2) : ''}${shape.a.ft2 ? L('leg2', far, 11) : ''}${L('leg', near, 12)}${L('torso', near, 20)}${onArm ? '' : L('lit', color, LIT[seg])}
   <circle class="hd" r="11" fill="${near}"/>${L('upper', far, 11)}${L('fore', arm, 9)}${onArm ? L('lit', color, LIT[seg]) : ''}${wt('load')}${shape.front ? wt('load2') : ''}</svg>`);
  const n = Object.fromEntries(['cable', 'leg2', 'leg', 'torso', 'lit', 'upper', 'fore', 'hd', 'load', 'load2'].map((k) => [k, el.querySelector('.' + k)]));
  const set = (t) => {
    const f = figureFrame(shape, t, seg);
    for (const k of ['cable', 'leg2', 'leg', 'torso', 'lit', 'upper', 'fore']) n[k]?.setAttribute('d', f[k]);
    n.hd.setAttribute('cx', f.head[0]); n.hd.setAttribute('cy', f.head[1]);
    for (const k of ['load', 'load2']) if (n[k]) {
      const [x, y] = f[k];
      if (load === 'dumbbell') n[k].setAttribute('d', `M${x - 6} ${y}h12M${x - 8} ${y - 5}v10M${x + 8} ${y - 5}v10`);
      else n[k].setAttribute('transform', `translate(${x} ${y})`);
    }
    return f;
  };
  set(0);
  return { el, set };
}
export function bodyMap(side, height) {
  const { x, y, width, height: H } = BODY_BOX, M = 'matrix(-1 0 0 1 200 0)';
  const two = (d, a) => `<path d="${d}" ${a}/><path d="${d}" transform="${M}" ${a}/>`;
  const el = h(`<svg width="${height * width / H}" height="${height}" viewBox="${x} ${y} ${width} ${H}" style="display:block;overflow:visible"><path d="${BODY_HEAD}" fill="#1a1c1f"/>${two(BODY_REST, 'fill="#1a1c1f"')}
  ${MUSCLE_IDS.map((m) => BODY[side][m] ? `<g>${two(BODY[side][m], 'fill="#24272b"')}<g class="m-${m}" opacity="0">${two(BODY[side][m], 'fill="#fff"')}</g></g>` : '').join('')}</svg>`);
  return { el, paint(m, color, level) { const g = el.querySelector('.m-' + m); if (!g) return; g.setAttribute('opacity', level); g.querySelectorAll('path').forEach((p) => p.setAttribute('fill', color)); } };
}

export function flame(size) {
  const a = id('fa'), b = id('fb');
  return h(`<svg width="${size}" height="${size * 1.2}" viewBox="0 0 100 120" style="display:block;overflow:visible"><defs><linearGradient id="${a}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd35c"/><stop offset=".5" stop-color="#ff9d2e"/><stop offset="1" stop-color="#ff5140"/></linearGradient><linearGradient id="${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d6"/><stop offset="1" stop-color="#ffc247"/></linearGradient></defs>
  <path class="fo" d="M54 4 C60 28 88 42 88 76 C88 101 71 116 50 116 C29 116 12 101 12 77 C12 58 23 48 29 34 C34 44 37 49 43 51 C50 38 47 20 54 4 Z" fill="url(#${a})"/><path class="fi" d="M51 58 C55 71 69 77 69 92 C69 105 61 112 50 112 C39 112 31 105 31 93 C31 82 38 78 41 69 C45 73 48 72 51 58 Z" fill="url(#${b})"/></svg>`);
}
export const FLAME_PATH = 'M54 4 C60 28 88 42 88 76 C88 101 71 116 50 116 C29 116 12 101 12 77 C12 58 23 48 29 34 C34 44 37 49 43 51 C50 38 47 20 54 4 Z';

export const leafTile = (s, color, flip, extra = '') => `<div class="lf" style="position:absolute;width:${s}px;height:${s}px;background:${color};border-radius:${flip ? '62% 0 62% 0' : '0 62% 0 62%'};${extra}"></div>`;

export { LEAF_L, LEAF_R, TAIL, SMILE };
