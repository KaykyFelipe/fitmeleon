import { scenes, CFG, W, H, rapidos, eventos } from './lib.js';
import * as marca from './brand.js';
const erros = []; window.erros = erros;
const stage = document.getElementById('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px';
const fontes = [...(marca.FONTES ?? []), '20px MDI'];
for (const f of fontes) { const r = await document.fonts.load(f).catch(() => []); if (!r.length) erros.push(`fonte não carregou: ${f}`); }
for (const m of CFG.cenas) await import(`./scenes/${m}.js`).catch((e) => erros.push(`scenes/${m}.js: ${e.message}`));
scenes.sort((a, b) => a.start - b.start);
for (const s of scenes) {
  s.el = document.createElement('div'); s.el.className = 'scene'; s.el.dataset.n = s.name; s.el.style.display = 'block'; stage.append(s.el);
  s.tl = gsap.timeline({ paused: true, data: s.start });
  try { s.tick = s.build(s.el, s.tl) || (() => {}); } catch (e) { erros.push(`cena ${s.name}: ${e.stack}`); s.tick = () => {}; }
  s.tl.set({}, {}, s.end - s.start + 1);
  s.el.style.display = 'none';
}
await Promise.all([...document.images].map((i) => i.decode().catch(() => erros.push(`imagem não abriu: ${i.src}`))));
/** Desenha o quadro do instante t. Tudo sai só de t: mesmo t, mesmo quadro. */
window.seek = (t) => {
  for (const s of scenes) {
    const on = t >= s.start && t < s.end;
    s.el.style.display = on ? 'block' : 'none';
    if (on) { s.tl.time(t - s.start); s.tick(t - s.start, t); }
  }
};
/** Quantas fotos o quadro de `t` precisa: mede quanto o que está na tela anda enquanto o obturador fica aberto. */
window.amostras = (t, ob, max) => {
  if (max < 2) return 1; if (rapidos.some(([a, b]) => t + ob > a && t < b)) return max;
  const ler = () => { const o = []; for (const s of scenes) if (s.el.style.display !== 'none') for (const n of s.el.querySelectorAll('*')) { if (n.closest('defs')) continue; const r = n.getBoundingClientRect(); o.push(r.x, r.y, r.right, r.bottom); } return o; };
  seek(t); const a = ler(); seek(t + ob); const b = ler(); if (a.length !== b.length) return max; let d = 0;
  for (let i = 0; i < a.length; i += 4) { if (b[i + 2] < 0 || b[i + 3] < 0 || b[i] > W || b[i + 1] > H || b[i] === b[i + 2]) continue; for (let k = 0; k < 4; k++) d = Math.max(d, Math.abs(a[i + k] - b[i + k])); }
  return d < 1.2 ? 1 : Math.min(max, Math.max(3, Math.ceil(d / (Math.min(W, H) * 0.0055))));
};
window.CONFIG = { ...CFG, eventos: eventos.sort((a, b) => a.t - b.t), cenasInfo: scenes.map((s) => ({ nome: s.name, de: s.start, ate: s.end })) };
erros.forEach((e) => console.error(e));
window.ready = true;
const q = new URLSearchParams(location.search).get('t'); seek(q ? +q : 0);
