import { C, scene, h, chars, chameleon, blink, figure, clamp, lerp, ph, eo, eio, back, rng } from '../lib.js';

/* 0–2 s · o olho no escuro */
scene('olho', 0, 2, (root, tl) => {
  const ring = 'todo treino tem uma cor';
  const cx = document.createElement('canvas').getContext('2d'); cx.font = '700 118px SG';
  const adv = [...ring].map((c) => (cx.measureText(c).width + 6) / 400 * 180 / Math.PI), tot = adv.reduce((a, b) => a + b, 0);
  let acc = -tot / 2; const ang = adv.map((a) => { const m = acc + a / 2; acc += a; return m; });
  root.append(h(`<svg class="fill" viewBox="0 0 1080 1920" width="1080" height="1920">
    <defs><path id="anel" d="M540 960 m-372 0 a372 372 0 1 1 744 0 a372 372 0 1 1 -744 0"/><clipPath id="palp"><ellipse class="lid" cx="540" cy="960" rx="262" ry="262"/></clipPath></defs>
    <g class="rg">${[...ring].map((c, i) => `<text class="rc" font-family="SG" font-weight="700" font-size="118" fill="#fff" text-anchor="middle" transform="rotate(${ang[i]} 540 960) translate(540 588)">${c}</text>`).join('')}</g>
    <g clip-path="url(#palp)"><circle cx="540" cy="960" r="262" fill="#24272b"/><circle class="pp" cx="540" cy="960" r="118" fill="#a4a9ae"/></g></svg>`));
  const lid = root.querySelector('.lid'), pp = root.querySelector('.pp'), rc = [...root.querySelectorAll('.rc')], rg = root.querySelector('.rg');
  const full = h(`<div class="abs" style="left:540px;top:960px;width:0;height:0"><div class="abs f" style="left:-118px;top:-118px;width:236px;height:236px;border-radius:50%;background:${C.blue}"></div></div>`); root.append(full);
  return (t) => {
    const open = eo(ph(t, 0.12, 0.4)) * blink(t, [0.98]);
    lid.setAttribute('ry', 262 * open);
    const lx = t < 0.5 ? 0 : t < 0.8 ? lerp(0, -92, eo(ph(t, 0.5, 0.62))) : t < 1.3 ? lerp(-92, 92, eo(ph(t, 0.8, 0.95))) : lerp(92, 0, eo(ph(t, 1.3, 1.45)));
    const ly = t < 1.3 ? -20 * Math.sin(ph(t, 0.5, 1.3) * Math.PI) : 0;
    pp.setAttribute('cx', 540 + lx); pp.setAttribute('cy', 960 + ly);
    rc.forEach((n, i) => { const p = ph(t, 0.3 + i * 0.036, 0.45 + i * 0.036); n.setAttribute('opacity', p); n.setAttribute('font-size', 118 * (0.4 + 0.6 * back(p))); if (i > 19) n.setAttribute('fill', [C.blue, C.red, C.green][i - 20]); });
    rg.setAttribute('transform', `rotate(${t * 7 - 7} 540 960)`);
    const z = ph(t, 1.5, 1.98); full.style.display = t > 1.48 ? 'block' : 'none';
    full.firstChild.style.transform = `scale(${t < 1.62 ? 1 + 0.18 * Math.sin(ph(t, 1.5, 1.62) * Math.PI) : 1 + 11 * ph(t, 1.62, 1.98) ** 3})`; full.style.opacity = ph(t, 1.48, 1.54);
  };
});

/* 2–6 s · cada verbo faz o que diz */
scene('corre', 2, 3, (root) => {
  root.style.background = C.blue;
  const rows = 9, H = 224; let s = '';
  for (let r = 0; r < rows; r++) {
    const mid = r === 4;
    s += `<div class="row t" data-r="${r}" style="position:absolute;left:0;top:${r * H - 58}px;height:${H}px;white-space:nowrap;font-size:${mid ? 340 : 226}px;line-height:${H}px;${mid ? 'color:#0b0c0d;z-index:3' : 'color:transparent;-webkit-text-stroke:3px rgba(11,12,13,.5)'}">${mid ? '' : 'corre corre corre corre corre'}</div>`;
  }
  root.append(h(`<div class="fill" style="transform:skewX(-14deg);transform-origin:50% 50%">${s}</div>`));
  const mid = root.querySelector('[data-r="4"]');
  const word = (o) => `<span class="w" style="position:absolute;left:0;top:0;opacity:${o}">${[...'corre'].map((c) => `<span class="ch">${c}</span>`).join('')}</span>`;
  mid.innerHTML = word(0.12) + word(0.22) + word(1); mid.style.width = '1080px';
  const w = [...mid.querySelectorAll('.w')], rr = [...root.querySelectorAll('.row')].filter((x) => x !== mid);
  return (t) => {
    rr.forEach((r, i) => { r.style.transform = `translateX(${(i % 2 ? -1 : 1) * (t * 620) - (i % 2 ? 300 : 1100)}px)`; });
    w.forEach((x, i) => { const lag = (2 - i) * 0.035, p = back(ph(t - lag, 0, 0.32), 1.2), out = ph(t - lag, 0.84, 1) ** 2; x.style.transform = `translateX(${lerp(-1300, 105, p) - (2 - i) * 26 + out * 1500}px)`; });
    [...w[2].children].forEach((c, i) => { c.style.transform = `translateY(${-Math.abs(Math.sin((t * 4 + i * 0.22) * Math.PI)) * 34}px)`; });
  };
});

const PRESS = { front: true, a: { sh: [115, 66], hip: [108, 108], ft: [124, 152], kn: [133, 128], ha: [131, 56] }, b: { sh: [115, 42], hip: [108, 86], ft: [113, 152], kn: [111, 119], ha: [129, -10] }, bend: { el: -1 } };
scene('levanta', 3, 4, (root) => {
  root.style.background = C.purple; root.style.boxShadow = '0 0 0 40px ' + C.purple;
  const f = figure(null, 'none', 'chest', '#0b0c0d', { shape: PRESS, box: { x: 20, y: -26, width: 160, height: 184 }, w: 1200, ht: 1380, near: '#0b0c0d', far: '#0b0c0d', arm: '#0b0c0d' });
  const wrap = h('<div class="abs" style="left:-60px;top:500px"></div>'); wrap.append(f.el); root.append(wrap);
  const bar = h(`<div class="abs" style="left:0;top:0;width:1080px;height:0"><div class="abs" style="left:0;top:-14px;width:1080px;height:28px;background:#fff"></div>
    <div class="abs t w" style="left:150px;width:780px;top:-190px;text-align:center;font-size:212px;line-height:200px;color:#fff;letter-spacing:-.05em">${[...'levanta'].map((c) => `<span class="ch">${c}</span>`).join('')}</div>
    ${[[14, 380], [88, 250]].map(([x, H]) => `<div class="abs" style="left:${x}px;top:${-H / 2}px;width:60px;height:${H}px;background:#fff"></div><div class="abs" style="right:${x}px;top:${-H / 2}px;width:60px;height:${H}px;background:#fff"></div>`).join('')}</div>`);
  root.append(bar); const ch = [...bar.querySelectorAll('.ch')];
  return (t) => {
    const p = t < 0.42 ? 0.1 - 0.1 * eo(ph(t, 0, 0.3)) : back(ph(t, 0.42, 0.68), 1.4), q = clamp(p, 0, 1.06);
    const fr = f.set(q); const y = 500 + (fr.load[1] + 26) * 7.5 - 12;
    const bend = t < 0.42 ? 0.5 : Math.sin(ph(t, 0.42, 0.95) * Math.PI * 3) * (1 - ph(t, 0.42, 0.95));
    bar.style.transform = `translateY(${y}px)`;
    ch.forEach((c, i) => { const k = 1 - ((i - 3) / 3) ** 2; c.style.transform = `translateY(${-bend * k * 26}px)`; });
    root.style.transform = t > 0.66 && t < 0.8 ? `translateY(${Math.sin(t * 190) * 10 * (1 - ph(t, 0.66, 0.8))}px)` : '';
  };
});

scene('pula', 4, 5, (root) => {
  root.style.background = C.red;
  root.append(h(`<svg class="fill" width="1080" height="1920"><path class="rb" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".45"/></svg>`));
  const box = h(`<div class="abs t" style="left:0;width:1080px;top:800px;text-align:center;font-size:500px;line-height:400px;color:#0b0c0d;letter-spacing:-.06em">${[...'pula'].map((c) => `<span class="ch" style="transform-origin:50% 88%">${c}</span>`).join('')}</div>`);
  root.append(box);
  const sh = h(`<div class="abs" style="left:0;top:1262px;width:1080px;height:40px">${[0, 1, 2, 3].map((i) => `<div class="abs" style="left:${90 + i * 235}px;top:0;width:200px;height:34px;border-radius:50%;background:rgba(11,12,13,.28)"></div>`).join('')}</div>`); root.append(sh);
  root.append(h(`<svg class="fill" width="1080" height="1920"><path class="rf" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round"/><rect x="6" y="905" width="44" height="190" rx="22" fill="#0b0c0d"/><rect x="1030" y="905" width="44" height="190" rx="22" fill="#0b0c0d"/></svg>`));
  const ch = [...box.querySelectorAll('.ch')], rb = root.querySelector('.rb'), rf = root.querySelector('.rf');
  return (t) => {
    const a = t * Math.PI * 4 + Math.PI * 0.1, y = 960 + Math.cos(a + Math.PI) * 900, front = Math.sin(a) < 0;
    const d = `M28 1000 C60 ${y} 1020 ${y} 1052 1000`; rf.setAttribute('d', front ? d : 'M0 0'); rb.setAttribute('d', front ? 'M0 0' : d);
    ch.forEach((c, i) => { const p = (((t * 2 - i * 0.07 + 0.02) % 1) + 1) % 1, up = Math.sin(clamp(p / 0.72) * Math.PI), land = p > 0.72 ? Math.sin(ph(p, 0.72, 1) * Math.PI) : 0;
      c.style.transform = `translateY(${-up * 270}px) scale(${1 + land * 0.16 - up * 0.05},${1 - land * 0.24 + up * 0.08})`;
      sh.children[i].style.transform = `scale(${1 - up * 0.45})`; });
  };
});

scene('come', 5, 6, (root) => {
  root.style.background = C.orange;
  root.append(h(`<div class="abs t" style="left:0;width:1080px;top:390px;text-align:center;font-size:720px;line-height:540px;color:#0b0c0d;letter-spacing:-.07em"><div class="g"><span class="ch">c</span><span class="ch">o</span></div><div class="g"><span class="ch">m</span><span class="ch">e</span></div></div>`));
  const bites = [[0.2, 900, 600, 1], [0.45, 120, 1440, -1], [0.7, 985, 1290, 1]].map(([a, x, y, s]) => { const g = h(`<div class="abs" style="left:${x}px;top:${y}px;width:0;height:0">${[[-s * 60, -120, 92], [-s * 110, -20, 100], [-s * 70, 90, 96], [s * 60, -20, 220]].map(([dx, dy, r]) => `<div class="abs" style="left:${dx - r}px;top:${dy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${C.orange}"></div>`).join('')}</div>`); root.append(g); return { a, g, x, y, s }; });
  const R = rng(5), cr = bites.flatMap((b) => Array.from({ length: 11 }, () => { const s = 14 + R() * 34, n = h(`<div class="abs" style="left:${b.x - b.s * 60}px;top:${b.y}px;width:${s}px;height:${s}px;background:#0b0c0d;border-radius:${R() > 0.5 ? '50%' : '30%'}"></div>`); root.append(n); return { n, a: b.a, vx: (R() - 0.5) * 1500, vy: -400 - R() * 900, r: R() * 700 }; }));
  const g = [...root.querySelectorAll('.g')];
  return (t) => {
    const p = back(ph(t, 0, 0.18), 1.6); g.forEach((x, i) => { x.style.transform = `scale(${lerp(0.6, 1, p)})`; });
    bites.forEach(({ a, g: n }) => { n.style.display = t >= a ? 'block' : 'none'; n.style.transform = `scale(${lerp(0.7, 1, back(ph(t, a, a + 0.09), 2))})`; });
    cr.forEach((c) => { const u = t - c.a; c.n.style.display = u > 0 ? 'block' : 'none'; c.n.style.transform = `translate(${c.vx * u}px,${c.vy * u + 2600 * u * u}px) rotate(${c.r * u}deg)`; });
    const k = [0.2, 0.45, 0.7].reduce((m, a) => (t > a && t < a + 0.1 ? 1 - ph(t, a, a + 0.1) : m), 0); root.firstChild.style.transform = `rotate(${k * 2.2}deg) scale(${1 - k * 0.03})`;
  };
});

/* 6–8 s · as quatro cores viram o logo */
scene('logo', 6, 8.5, (root, tl) => {
  root.style.background = C.bg;
  const cols = [C.blue, C.purple, C.red, C.green];
  const st = cols.map((c, i) => { const n = h(`<div class="abs" style="left:${i * 270}px;top:0;width:271px;height:1920px;background:${c}"></div>`); root.append(n); return n; });
  const box = h('<div class="abs" style="left:90px;top:640px;width:900px;height:507px"></div>'); root.append(box);
  const cam = chameleon({ size: 900, plates: true }); box.append(cam.el);
  const q = (s) => cam.el.querySelector(s);
  const wm = h('<div class="abs" style="left:150px;top:1240px;width:780px;height:107px;overflow:hidden"><img src="assets/fitmeleon-logotipo-branco.png" width="780"></div>'); root.append(wm);
  return (t) => {
    st.forEach((n, i) => { const up = i % 2 ? 1 : -1, a = eo(ph(t, 0, 0.16)), b = ph(t, 0.26 + i * 0.02, 0.5) ** 2; n.style.transform = `translate(${b * (1.5 - i) * 270}px,${up * 1920 * (1 - a) + b * -20}px) scale(${1 - b * 0.55},${1 - b * 0.94})`; n.style.opacity = t < 0.52 ? 1 : 0; });
    const pop = back(ph(t, 0.47, 0.75), 2.2); q('.ll').setAttribute('transform', `translate(512 590) scale(${pop}) translate(-512 -590)`); q('.lr').setAttribute('transform', `translate(512 590) scale(${back(ph(t, 0.52, 0.8), 2.2)}) translate(-512 -590)`);
    const slam = ph(t, 0.78, 1) ** 3; q('.pl').setAttribute('transform', `translate(${-700 * (1 - slam)} 0)`); q('.pr').setAttribute('transform', `translate(${700 * (1 - slam)} 0)`);
    const hit = t > 1 ? Math.exp(-(t - 1) * 9) : 0; q('.ll').parentNode.style.transform = `translateY(${Math.sin((t - 1) * 60) * 16 * hit}px) scale(${1 + hit * 0.05})`;
    const c = t < 0.75 ? C.blue : t < 1 ? C.purple : t < 1.25 ? C.red : C.green;
    cam.set({ color: c, open: blink(t, [1.55]) * eo(ph(t, 0.6, 0.8)), x: t < 1.05 ? 0.9 : lerp(0.9, -0.4, eo(ph(t, 1.05, 1.2))), y: t < 1.7 ? -0.4 : 1 });
    wm.style.clipPath = `inset(0 ${100 - 100 * eio(ph(t, 1, 1.4))}% 0 0)`;
    const up = ph(t, 1.8, 2.2) ** 2; box.style.transform = `translateY(${-up * 300}px)`; wm.style.transform = `translateY(${-up * 300}px)`;
  };
});
