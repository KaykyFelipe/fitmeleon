// Peças de interface: celular, toque, ondas de cor e pasta. Usam as cores da marca.
import { CFG, W, H, h, ic, mix } from './base.js';
import { C, ABAS, ACAO, EMBLEMA } from './brand.js';
/** Centro e escala do celular (tela de 390 × 844). Ajuste em video.config.js, campo `celular`. */
export const { x: PX, y: PY, escala: PS } = { x: W / 2, y: 1150 * H / 1920, escala: 1.74 * H / 1920, ...CFG.celular };
/** Raio que cobre o quadro inteiro a partir de qualquer ponto. */
const RAIO = Math.ceil(Math.hypot(W, H)) + 47;
export const nav = (active, color = ACAO) => `<div class="nav">${ABAS.map((n, i) => `<div><span style="${i === active ? `background:${color}29` : ''}">${ic(n, 25, i === active ? color : C.sub)}</span></div>`).join('')}</div>`;
export function phone(inner, active = 0, color = ACAO) {
  const el = h(`<div class="phone"><div class="screen"><div class="island"></div><div class="status"><span>9:41</span><span style="display:flex;gap:5px">${ic('signal', 15)}${ic('wifi', 15)}${ic('battery', 15)}</span></div>${inner}${active >= 0 ? nav(active, color) : ''}</div></div>`);
  gsap.set(el, { x: PX - 207, y: PY - 434, scale: PS, transformPerspective: 1800 });
  return el;
}
/** Posição, no quadro do vídeo, de um ponto da tela do celular. */
export const at = (px, py, s = PS, cx = PX, cy = PY) => [cx + (px + 12 - 207) * s, cy + (py + 12 - 434) * s];

/** Toque: a bolinha chega, aperta e solta uma onda. */
export function tap(root, tl, x, y, t, color = '#ffffff') {
  const el = h(`<div class="tap" style="left:${x}px;top:${y}px"><div class="r" style="border-color:${color}"></div><div class="d"></div></div>`);
  root.append(el);
  const [r, d] = el.children;
  gsap.set(el, { autoAlpha: 0 }); gsap.set(r, { scale: 0.5, opacity: 0 });
  tl.fromTo(el, { autoAlpha: 0, x: 90, y: 130 }, { autoAlpha: 1, x: 0, y: 0, duration: 0.3, ease: 'power2.out', immediateRender: false }, t - 0.34)
    .fromTo(d, { scale: 1 }, { scale: 0.72, duration: 0.08, ease: 'power2.in', immediateRender: false }, t - 0.06)
    .to(d, { scale: 1.1, opacity: 0, duration: 0.25 }, t + 0.06)
    .fromTo(r, { scale: 0.6, opacity: 1 }, { scale: 3, opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, t)
    .set(el, { autoAlpha: 0 }, t + 0.52);
}
/** Onda de cor que nasce num ponto. */
export function wave(root, tl, color, x, y, t, d = 0.5, before = null) {
  const el = h(`<div class="fill" style="background:${color}"></div>`);
  before ? root.insertBefore(el, before) : root.append(el);
  const s = { r: 0 }; const f = () => { el.style.clipPath = `circle(${s.r}px at ${x}px ${y}px)`; el.style.display = s.r > 0 ? 'block' : 'none'; }; f();
  tl.fromTo(s, { r: 0 }, { r: RAIO, duration: d, ease: 'power2.in', onUpdate: f, immediateRender: false }, t);
  return el;
}
/** Revela a cena inteira com uma onda. */
export function enter(root, tl, x, y, d = 0.45) {
  const s = { r: 0 }; const f = () => { root.style.clipPath = s.r >= RAIO - 1 ? 'none' : `circle(${s.r}px at ${x}px ${y}px)`; }; f();
  tl.fromTo(s, { r: 0 }, { r: RAIO, duration: d, ease: 'power2.in', onUpdate: f }, 0);
}
/** Pasta que abre. Partes: el, front (gire rotationX para abrir), backp, papers, name. */
export function folder({ w = 860, hgt = 600, color = ACAO, tab = 'A', name = '', meta = '', nameSize = 84 }) {
  const dark = mix(color, '#000000', 0.42), mid = mix(color, '#ffffff', 0.1), r = w * 0.055;
  const el = h(`<div class="folder" style="position:absolute;width:${w}px;height:${hgt}px;perspective:${w * 3.4}px;perspective-origin:50% 20%">
    <div class="fback fill"><div style="position:absolute;left:0;top:${-hgt * 0.13}px;width:${w * 0.36}px;height:${hgt * 0.3}px;background:${dark};border-radius:${r}px ${r * 1.4}px 0 0"></div>
      <div style="position:absolute;inset:0;background:${dark};border-radius:0 ${r}px ${r}px ${r}px"></div>
      <div class="ftab t" style="position:absolute;left:${w * 0.05}px;top:${-hgt * 0.115}px;font-size:${hgt * 0.1}px;line-height:${hgt * 0.13}px;color:#fff;letter-spacing:0">${tab}</div></div>
    <div class="fpapers fill"></div>
    <div class="ffront" style="position:absolute;left:0;right:0;top:${hgt * 0.1}px;bottom:0;transform-origin:50% 100%;background:linear-gradient(${mid},${color} 30%);border-radius:${r}px;box-shadow:0 -${hgt * 0.02}px ${hgt * 0.07}px rgba(0,0,0,.28)">
      <svg style="position:absolute;right:${w * 0.05}px;bottom:${hgt * 0.07}px;opacity:.2" width="${w * 0.25}" viewBox="${EMBLEMA.viewBox}">${EMBLEMA.svg}</svg>
      <div class="fname t" style="position:absolute;left:${w * 0.06}px;top:${hgt * 0.1}px;right:${w * 0.06}px;font-size:${nameSize}px;color:#0b0c0d">${name}</div>
      <div class="fmeta" style="position:absolute;left:${w * 0.06}px;bottom:${hgt * 0.09}px;font:600 ${w * 0.042}px Inter;color:rgba(11,12,13,.78)">${meta}</div></div></div>`);
  return { el, front: el.querySelector('.ffront'), backp: el.querySelector('.fback'), papers: el.querySelector('.fpapers'), name: el.querySelector('.fname'), dark };
}
