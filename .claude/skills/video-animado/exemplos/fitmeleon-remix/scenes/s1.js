// 0 a 5,5 s · todo dia igual → a fila para → a linha vira um olho fechado → o olho abre e tudo ganha cor
import { C, W, H, BATIDA as B, COMPASSO as K, SOM, scene, h, figure, chameleon, liquido, tons, forma, iris, rolo, camera, ph, eo, eio, back, clamp, lerp, blink, rapido } from '../lib.js';

/* Todo mundo fazendo o mesmo agachamento, no mesmo tempo, sem cor. A fila anda e para junto com o toca-discos. */
scene('igual', 0, K + 2 * B, (root, tl) => {
  const f = forma(root, { x: W / 2, y: H / 2, w: W, h: H, r: 0, cor: '#c9cdd1' }), g = [], mundo = h('<div class="abs" style="left:0;top:0"></div>'); f.el.append(mundo);
  for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) { if (y === 3) continue;  const b = figure('squat', 'bar', 'quads', '#9da3a9', { w: 210, ht: 250, near: '#a9aeb4', far: '#b7bbc0', arm: '#b0b5ba', weight: '#8d939a', hole: 'rgba(201,205,209,.6)' }), c = h(`<div class="abs" style="left:${x * 232 - 130}px;top:${H / 2 + (y - 3) * 292 - 125 + Math.sign(y - 3) * -8}px"></div>`); c.append(b.el); mundo.append(c); g.push([b, c, y]); }
  const faixa = h(`<div class="abs" style="left:0;width:${W}px;top:${H / 2 - 105}px;height:210px;background:#c9cdd1"></div>`); f.el.append(faixa);
  const r = rolo([['Segunda', -1], ['Terça', B], ['Quarta', 2 * B], ['Quinta', 3 * B], ['Sexta', 4 * B]], { tam: 104, css: `right:${W / 2 + 16}px;top:${H / 2 - 62}px;width:460px;text-align:right;font-family:var(--titulo);font-weight:700;letter-spacing:-.04em;color:#0b0c0d`, d: 0.26 });
  f.el.append(r.el, h(`<div class="abs t" style="left:${W / 2 + 22}px;top:${H / 2 - 62}px;font-size:104px;line-height:1.15;color:#7f858c">igual.</div>`));
  // a tela fecha até virar uma linha
  f.vai(tl, { h: 10, w: 620, r: 5 }, K + B * 0.72, B * 1.05, 'expo.inOut'); tl.to(f.s, { cor: '#f4f5f6', duration: 0.2, onUpdate: f.pinta }, K + B * 1.3);
  tl.to([r.el, faixa.nextSibling.nextSibling, faixa], { opacity: 0, duration: 0.16 }, K + B * 1.2);
  const anda = (t) => { const p = K * 0.95, d = 0.75; return t < p ? t : p + d * (1 - (1 - clamp((t - p) / d)) ** 2.6) / 2.6; };
  return (t) => { r.desenha(t); const u = anda(t); for (const [b, c, y] of g) { b.set(0.5 - 0.5 * Math.cos((u / B) * Math.PI)); c.style.transform = `translateX(${(y % 2 ? 1 : -1) * (u * 46 - 40)}px)`; } mundo.style.transform = `translate(${W / 2 - f.s.w / 2 ? -(W - f.s.w) / 2 : 0}px,${-(H - f.s.h) / 2}px)`; faixa.parentNode.style.setProperty('--y', 0); [r.el, faixa, faixa.nextSibling.nextSibling].forEach((n) => { n.style.translate = `${-(W - f.s.w) / 2}px ${-(H - f.s.h) / 2}px`; }); };
});

/* A linha é a pálpebra. Dois batimentos, silêncio, e o olho abre na queda. */
const T2 = K + 2 * B;
scene('olho', T2, 2 * K, (root, tl) => {
  root.style.background = C.bg; const l = h(`<div class="abs" style="left:${W / 2 - 310}px;top:${H / 2 - 5}px;width:620px;height:10px;border-radius:5px;background:#f4f5f6"></div>`), a = h(`<div class="abs" style="left:0;top:0;width:${W}px;height:${H}px;background:radial-gradient(circle at 50% 50%,${C.green}55,transparent 44%)"></div>`); root.append(a, l);
  const s = h(`<div class="abs t" style="left:0;right:0;top:${H / 2 + 90}px;text-align:center;font-size:92px;color:#fff">Até você <span style="color:${C.green}">mudar.</span></div>`); root.append(s);
  tl.fromTo(s, { opacity: 0, y: 30, filter: 'blur(14px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.24, ease: 'power3.out' }, 0.04);
  return (t) => { const p = [0, 0.19, B, B + 0.19].reduce((o, x, i) => Math.max(o, t >= x ? Math.exp(-(t - x) * 13) * (i % 2 ? 0.65 : 1) : 0), 0); l.style.transform = `scale(${1 + p * 0.16},${1 + p * 3.4})`; a.style.opacity = p * 0.9; };
});

/* Queda: o camaleão. Olha para os lados, pisca, e a câmera entra na pupila. */
export const PX = W / 2, PY = 800;
scene('cor', 2 * K, 3 * K + 0.02, (root, tl) => {
  root.style.background = C.bg; const v = h('<div class="fill"></div>'), l = liquido({ semente: 2, vel: 1.5 }); v.append(l.el); root.append(v); iris(tl, v, W / 2, H / 2, 0, 0.17, { macio: 90, ease: 'power2.in' });
  const cam = camera(root, { treme: 1 }); const S = 860, e = S / 390, c = chameleon({ size: S, color: '#0b0c0d', bg: '#f4f5f6' }); c.el.style.left = `${W / 2 - S / 2}px`; c.el.style.top = `${H / 2 - 330 * e / 2 - 90}px`; cam.el.append(c.el);
  const ox = W / 2 - S / 2 + (620 - 317) * e, oy = H / 2 - 330 * e / 2 - 90 + (415 - 285) * e;  // centro do olho no mundo
  tl.set(cam.s, { x: ox, y: oy, z: 2.6 }, 0).to(cam.s, { x: W / 2, y: H / 2 + 60, z: 1, duration: 0.5, ease: 'expo.out' }, 0.02); cam.pancada(0, 26);
  const s = h(`<div class="abs t" style="left:0;width:${W}px;text-align:center;top:${H / 2 + 470}px;font-size:98px;line-height:1.02;color:#0b0c0d">E se cada treino<br>tivesse uma cor?</div>`); cam.el.append(s); tl.from(s, { y: 160, opacity: 0, duration: 0.42, ease: 'back.out(1.5)' }, B * 0.75);
  // a câmera mergulha na pupila até ela virar o círculo da próxima cena (raio 250)
  // o zoom cresce em proporção constante e a pupila anda em linha reta na tela: sem isso ela chega torta
  const z1 = 250 / (24 * e), D0 = B * 1.15, mergulha = (t) => { const p = ph(t, K - D0, K); if (!p) return; const q = p ** 2.4, z = z1 ** q, P = eio(p), sx = lerp(W / 2 + (ox - W / 2), PX, P), sy = lerp(H / 2 + (oy - H / 2 - 60), PY, P); Object.assign(cam.s, { z, x: ox - (sx - W / 2) / z, y: oy - (sy - H / 2) / z }); }; rapido(3 * K - B * 0.35, 3 * K);
  const olha = [[0, 0, 0], [B * 0.9, -0.95, 0.1], [B * 1.75, 0.95, -0.1], [B * 2.6, 0, 0]];
  return (t, T) => { l.desenha(T, tons(C.green)); if (t > 0.53) Object.assign(cam.s, { x: W / 2, y: H / 2 + 60, z: 1 }); mergulha(t); cam.desenha(t); let x = 0, y = 0; for (let i = 0; i < olha.length; i++) { const p = eo(ph(t, olha[i][0], olha[i][0] + 0.16)); x = lerp(x, olha[i][1], p); y = lerp(y, olha[i][2], p); } const p = ph(t, K - B * 0.9, K - B * 0.1);
    c.set({ x, y, open: t < 0.12 ? eo(t / 0.12) : blink(t, [B * 1.62]), bg: '#f4f5f6' }); c.el.style.transform = `scale(${1 + 0.022 * SOM.bumbo(T)},${1 - 0.02 * SOM.bumbo(T)})`; s.style.opacity = t > K - B * 0.9 ? 1 - ph(t, K - B * 0.9, K - B * 0.5) : s.style.opacity; };
});
