import { C, scene, h, ic, chars, phone, at, tap, wave, enter, folder, figure, rep, chameleon, blink, clamp, lerp, ph, eo, eio, back, br, mix } from '../lib.js';
import { pathOf, paw } from './s2.js';

export const FICHA = [['Supino reto', 'bench', 'bar', 'chest', '4 × 10', '60 kg'], ['Supino inclinado', 'incline', 'bar', 'chest', '3 × 12', '45 kg'], ['Tríceps na polia', 'pushdown', 'none', 'triceps', '4 × 12', '25 kg'], ['Desenvolvimento', 'press', 'bar', 'shoulders', '3 × 10', '30 kg']];
const PASTAS = [
  { color: C.purple, tab: 'A', name: 'Peito e tríceps', meta: 'Academia · 4 exercícios · 50 min' },
  { color: C.blue, tab: 'B', name: 'Tiros na pista', meta: 'Corrida · 6 tiros · 35 min' },
  { color: C.red, tab: 'C', name: 'WOD 21-15-9', meta: 'Crossfit · 2 movimentos · 12 min' },
  { color: C.green, tab: 'D', name: '5 rounds na sala', meta: 'Casa · 5 rounds · 25 min' },
];

/* 14–22 s · as fichas são pastas */
scene('fichas', 14, 22.05, (root, tl) => {
  root.style.background = C.purple; enter(root, tl, 540, 1130, 0.42);
  const head = h(`<div class="head">${chars('sua ficha\né uma pasta')}</div>`); root.append(head);
  gsap.set(head.querySelectorAll('.ch'), { transformPerspective: 500 });
  tl.from(head.querySelectorAll('.ch'), { rotationX: -110, opacity: 0, transformOrigin: '50% 0%', duration: 0.5, stagger: 0.028, ease: 'back.out(1.8)' }, 0.34);
  const p = phone(`<div class="abs t" style="left:20px;top:66px;font-size:33px">Fichas</div><div class="abs sub" style="left:20px;top:104px;font:500 15px Inter">4 pastas, uma cor para cada treino</div>
    <div class="abs" style="right:18px;top:68px;width:46px;height:46px;border-radius:50%;background:${C.green};color:${C.bg};display:flex;align-items:center;justify-content:center">${ic('plus', 28)}</div><div class="abs stack" style="left:0;top:0;width:390px;height:844px"></div>`, 1);
  root.append(p); const stack = p.querySelector('.stack');
  const fs = PASTAS.map((o, i) => { const f = folder({ ...o, w: 350, hgt: 244, nameSize: 34 }); gsap.set(f.el, { x: 20, y: 172 + i * 108 }); stack.append(f.el); return f.el; });
  tl.fromTo(p, { x: 333 + 1200, rotationY: -40, rotationZ: 7 }, { x: 333, rotationY: 0, rotationZ: 0, duration: 0.6, ease: 'back.out(1.1)' }, 0.22)
    .from(fs, { y: 900, rotation: (i) => (i % 2 ? 9 : -9), duration: 0.55, stagger: 0.09, ease: 'back.out(1.3)' }, 0.5);
  // toque na pasta A
  tap(root, tl, ...at(150, 236), 2.0);
  tl.to(fs[0], { y: 150, scale: 1.03, duration: 0.16, ease: 'power2.out' }, 1.98)
    .to(fs.slice(1), { y: '+=720', rotation: (i) => [6, -7, 8][i], duration: 0.42, stagger: 0.05, ease: 'power2.in' }, 2.08);
  const night = h('<div class="fill"></div>'); root.append(night); wave(night, tl, C.bg, ...at(195, 290), 2.2, 0.42);
  night.append(h(`<div class="fill gl" style="background:radial-gradient(circle at 50% 62%,rgba(160,113,255,.42),rgba(160,113,255,0) 62%)"></div>`)); tl.from(night.querySelector('.gl'), { opacity: 0, duration: 0.4 }, 2.5);
  // pasta grande
  const big = folder({ ...PASTAS[0], w: 860, hgt: 600, nameSize: 92 }); root.append(big.el);
  const [bx, by] = at(20, 150), k0 = 350 * 1.74 / 860;
  gsap.set(big.el, { x: bx, y: by, scale: k0, transformOrigin: '0 0', autoAlpha: 0 });
  tl.set(big.el, { autoAlpha: 1 }, 2.16).set(fs[0], { autoAlpha: 0 }, 2.16)
    .to(big.el, { x: 110, y: 1090, scale: 1, duration: 0.5, ease: 'back.out(1.25)' }, 2.2);
  const hd2 = h(`<div class="head" style="color:#fff">${chars('abriu,\ntreinou')}</div>`); root.append(hd2);
  tl.from(hd2.querySelectorAll('.ch'), { rotationX: 100, y: 60, opacity: 0, transformOrigin: '50% 100%', duration: 0.42, stagger: 0.03, ease: 'back.out(2)' }, 3.0);
  // a frente abre
  tl.to(big.front, { rotationX: -62, duration: 0.5, ease: 'back.out(1.6)' }, 2.72);
  // papéis
  const figs = [];
  const paper = FICHA.map(([n, mv, ld, mu, sets, kg], i) => {
    const el = h(`<div class="abs" style="left:0;top:0;width:470px;height:560px;border-radius:34px;background:#fff;color:${C.bg};box-shadow:0 14px 50px rgba(0,0,0,.35);overflow:hidden">
      <svg class="fill" width="470" height="560"><g stroke="#e7e3f3" stroke-width="3">${[0, 1, 2, 3, 4, 5, 6].map((j) => `<path d="M0 ${70 + j * 56}H470"/>`).join('')}</g></svg>
      <div class="abs" style="left:26px;top:22px;font:700 42px SG;color:${C.purple}">${i + 1}</div><div class="abs fg" style="left:75px;top:44px"></div>
      <div class="abs t" style="left:28px;top:398px;font-size:49px;letter-spacing:-.04em;white-space:nowrap">${n}</div><div class="abs" style="left:28px;bottom:32px;font:600 38px Inter;color:#5b5570">${sets}</div><div class="abs" style="right:28px;bottom:26px;font:700 44px SG;color:#7a45ea">${kg}</div></div>`);
    const f = figure(mv, ld, mu, C.purple, { w: 320, ht: 330, near: '#7d838b', far: '#a2a7ad', arm: '#8e949b', prop: '#d3d0de', weight: C.bg, hole: 'rgba(255,255,255,.5)' }); el.querySelector('.fg').append(f.el); figs.push(f); return el;
  });
  const holder = h('<div class="fill"></div>'); root.insertBefore(holder, big.el);
  // os papéis ficam entre o fundo e a frente da pasta: o fundo sai para uma camada de trás
  const rear = h('<div class="abs" style="left:0;top:0;width:860px;height:600px;transform-origin:0 0"></div>'); root.insertBefore(rear, holder); rear.append(big.backp);
  gsap.set(rear, { x: bx, y: by, scale: k0, autoAlpha: 0 }); tl.set(rear, { autoAlpha: 1 }, 2.16).to(rear, { x: 110, y: 1090, scale: 1, duration: 0.5, ease: 'back.out(1.25)' }, 2.2);
  paper.forEach((el, i) => {
    holder.append(el); const o = i - 1.5;
    gsap.set(el, { x: 305 + o * 40, y: 1130, scale: 0.8, rotation: 0, autoAlpha: 0 });
    tl.set(el, { autoAlpha: 1 }, 2.7)
      .to(el, { x: 305 + o * 178, y: 610 + o * o * 26, rotation: o * 9, scale: 0.86, duration: 0.55, ease: 'back.out(1.7)' }, 2.84 + i * 0.075)
      .to(el, { x: i % 2 ? 562 : 48, y: i < 2 ? 420 : 1006, rotation: 0, scale: 1, duration: 0.5, ease: 'back.out(1.15)' }, 4.25 + i * 0.09);
  });
  tl.to([rear, big.el], { y: 2300, duration: 0.5, ease: 'power2.in' }, 4.3);
  const cta = h(`<div class="abs" style="left:48px;top:1636px;width:984px;height:176px;border-radius:88px;background:${C.purple};display:flex;align-items:center;justify-content:center;gap:22px;color:${C.bg};font:700 68px SG;letter-spacing:-.03em"><span class="lb" style="display:flex;align-items:center;gap:20px">${ic('play', 84)}Iniciar treino</span></div>`); root.append(cta);
  tl.from(cta, { y: 420, duration: 0.5, ease: 'back.out(1.5)' }, 5.2).to(cta, { scale: 1.045, duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 5.95);
  tap(root, tl, 540, 1724, 7.0);
  tl.to(cta, { scale: 0.94, duration: 0.09 }, 6.98).to(cta.querySelector('.lb'), { opacity: 0, duration: 0.15 }, 7.12)
    .to(cta, { left: -40, top: -40, width: 1160, height: 2000, borderRadius: 0, scale: 1, duration: 0.55, ease: 'power3.inOut' }, 7.2);
  return (t) => { figs.forEach((f, i) => f.set(rep(t + i * 0.12, 1))); };
});

/* 22–28 s · contagem com anilhas e treino ao vivo */
scene('treino', 22, 28.5, (root, tl) => {
  root.style.background = C.purple;
  const cnt = h('<div class="fill"></div>'); root.append(cnt);
  const plates = [[150, 1300], [290, 1000], [410, 700]].map(([x, H], i) => [0, 1].map((s) => { const n = h(`<div class="abs" style="${s ? 'right' : 'left'}:${x - 130}px;top:${960 - H / 2}px;width:104px;height:${H}px;background:${i === 2 ? '#0b0c0d' : i === 1 ? '#0b0c0d' : '#0b0c0d'};border-radius:14px"></div>`); cnt.append(n); tl.from(n, { x: s ? 700 : -700, duration: i ? 0.2 : 0.1, ease: 'power3.in' }, i * 0.5 - (i ? 0.1 : 0)); return n; }));
  const dig = ['3', '2', '1', 'bora!'].map((c, i) => { const n = h(`<div class="abs t" style="left:0;width:1080px;top:${i < 3 ? 620 : 700}px;text-align:center;font-size:${i < 3 ? 700 : 420}px;line-height:${i < 3 ? 680 : 500}px;color:#fff">${c}</div>`); cnt.append(n); tl.fromTo(n, { scale: 1.9, opacity: 0 }, { scale: 1, opacity: 1, duration: i ? 0.16 : 0.08, ease: 'power3.in' }, i * 0.5 - (i ? 0.1 : 0)); if (i < 3) tl.set(n, { autoAlpha: 0 }, (i + 1) * 0.5 - 0.06); return n; });
  tl.to(plates.flat(), { x: (i) => (i % 2 ? 900 : -900), duration: 0.24, ease: 'power2.in' }, 1.42);
  const live = h('<div class="fill"></div>'); root.append(live);
  const s = { r: 0 }; const f0 = () => { live.style.clipPath = s.r > 2200 ? 'none' : `circle(${s.r}px at 540px 960px)`; }; f0(); tl.to(s, { r: 2250, duration: 0.38, ease: 'power2.in', onUpdate: f0 }, 1.8);
  live.append(h(`<div class="fill" style="background:radial-gradient(circle at 50% 40%,#3a2466,#0b0c0d 70%)"></div>`));
  const big = h(`<div class="abs t num" style="left:60px;top:66px;font-size:330px;line-height:300px;color:${C.purple}">6</div>`); live.append(big);
  const lab = h(`<div class="abs t" style="left:530px;top:150px;font-size:112px;color:#fff">${chars('repetições\nna batida')}</div>`); live.append(lab); lab.style.fontSize = '100px';
  tl.from(lab.querySelectorAll('.ch'), { y: 60, opacity: 0, duration: 0.3, stagger: 0.02, ease: 'back.out(2)' }, 2.1);
  const resp = h(`<div class="abs t" style="left:0;width:1080px;top:96px;text-align:center;font-size:250px;line-height:250px;color:${C.purple}">${[...'respira'].map((c) => `<span class="ch">${c}</span>`).join('')}</div>`); live.append(resp); const rch = [...resp.children];
  tl.to([big, lab], { autoAlpha: 0, y: -60, duration: 0.25, ease: 'power2.in' }, 4.95).from(rch, { opacity: 0, duration: 0.35, stagger: { each: 0.04, from: 'center' } }, 5.1);
  const p = phone(`<div class="abs" style="left:20px;top:64px;font:600 17px SG;display:flex;gap:8px;align-items:center">${ic('chevron-down', 24)}Peito e tríceps</div>
    <div class="abs num" style="right:18px;top:60px;height:34px;padding:0 13px;border-radius:17px;background:${C.purple}2e;color:${C.purple};font:600 16px/34px SG"><span class="clk">12:34</span></div>
    <div class="card" style="left:16px;top:108px;width:358px;height:312px;background:radial-gradient(circle at 50% 45%,#34245c,#16181a 72%);overflow:hidden"><div class="abs fg" style="left:29px;top:22px"></div></div>
    <div class="abs t" style="left:20px;top:440px;font-size:36px">Supino reto</div><div class="abs sub se" style="left:20px;top:480px;font:500 16px Inter">Série 3 de 4</div>
    <div class="abs" style="left:20px;top:514px;width:350px;display:flex;gap:8px">${[0, 1, 2, 3].map(() => `<div style="flex:1;height:12px;border-radius:6px;background:${C.border};overflow:hidden"><div class="sg" style="height:12px;border-radius:6px;background:${C.purple};width:0"></div></div>`).join('')}</div>
    <div class="card" style="left:16px;top:546px;width:173px;height:112px"><div class="abs sub" style="left:16px;top:13px;font:500 14px Inter">Repetições</div><div class="abs t num rp" style="left:16px;top:38px;font-size:56px;line-height:60px">6</div></div>
    <div class="card" style="left:201px;top:546px;width:173px;height:112px"><div class="abs sub" style="left:16px;top:13px;font:500 14px Inter">Carga</div><div class="abs t num kg" style="left:16px;top:38px;font-size:56px;line-height:60px">60<span style="font:500 18px Inter"> kg</span></div></div>
    <div class="abs bt" style="left:16px;top:680px;width:358px;height:70px;border-radius:35px;background:${C.purple};color:${C.bg};display:flex;align-items:center;justify-content:center;gap:8px;font:700 22px SG">${ic('check-bold', 24)}Concluir série</div>
    <div class="rest abs" style="left:0;top:0;width:390px;height:844px;background:#0b0c0d;z-index:7"><div class="abs t" style="left:0;width:390px;top:92px;text-align:center;font-size:40px">Descansa</div><div class="abs sub" style="left:0;width:390px;top:138px;text-align:center;font:500 16px Inter">o camaleão também cochila</div><div class="abs cz" style="left:75px;top:196px;width:240px;height:210px"></div><div class="abs hand zz" style="left:290px;top:170px;font-size:50px;color:${C.purple}">z</div><div class="abs hand zz" style="left:318px;top:130px;font-size:38px;color:${C.purple}">z</div>
      <div class="abs t num rs" style="left:0;width:390px;top:440px;text-align:center;font-size:120px">0:45</div><div class="abs" style="left:36px;top:586px;width:318px;height:16px;border-radius:8px;background:${C.border}"><div class="rb" style="height:16px;border-radius:8px;background:${C.purple}"></div></div><div class="abs" style="left:0;width:390px;top:640px;text-align:center;font:600 18px SG">Próxima: série 4, 62,5 kg</div></div>`, -1);
  live.append(p);
  tl.fromTo(p, { scale: 2.9, y: 716 - 60 }, { scale: 1.74, y: 716, duration: 0.75, ease: 'power3.out' }, 1.9).to(p, { scale: 1.96, y: 816, duration: 1.6, ease: 'sine.inOut' }, 2.7);
  const fg = figure('bench', 'bar', 'chest', C.purple, { w: 300, ht: 270 }); p.querySelector('.fg').append(fg.el);
  const q = (x) => p.querySelector(x), sg = [...p.querySelectorAll('.sg')], zz = [...p.querySelectorAll('.zz')], rest = q('.rest');
  const zc = chameleon({ size: 240, color: C.purple }); q('.cz').append(zc.el);
  tap(live, tl, ...at(195, 715, 1.96, 540, 1250), 4.5); tl.to(q('.bt'), { scale: 0.93, duration: 0.08, yoyo: true, repeat: 1 }, 4.47);
  const rec = h(`<div class="abs hand" style="left:270px;top:1180px;white-space:nowrap;font-size:176px;color:${C.bg};background:#ffd35c;border-radius:44px;padding:16px 54px 34px">recorde!</div>`); live.append(rec);
  tl.fromTo(rec, { scale: 2.4, opacity: 0, rotation: 12 }, { scale: 1, opacity: 1, rotation: -8, duration: 0.2, ease: 'power3.in' }, 4.62).to(rec, { y: -500, rotation: 10, opacity: 0, duration: 0.24, ease: 'power2.in' }, 4.96);
  gsap.set(rest, { yPercent: 100 }); tl.to(rest, { yPercent: 0, duration: 0.36, ease: 'power3.out' }, 5.0);
  return (t) => {
    // sobe nas batidas 24,5 25 25,5 26
    const T = t - 2.5, n = 7 + clamp(Math.floor(T / 0.5 + 1), 0, 3), pw = T < 0 ? 0 : ((T % 0.5) / 0.5);
    fg.set(t < 4.25 ? 1 - rep(t, 0.5) : 0.0); const v = t < 2.5 ? 7 : n; big.textContent = v; q('.rp').textContent = v;
    const b = T >= 0 && T < 2 ? (1 - pw) ** 3 : 0; big.style.transform = `scale(${1 + b * 0.16}) rotate(${-b * 4}deg)`; big.style.transformOrigin = '40% 60%';
    sg.forEach((x, i) => { x.style.width = (i < 2 ? 100 : i === 2 ? (t < 4.5 ? (v - 6) / 5 * 100 : 100) : 0) + '%'; });
    q('.clk').textContent = `12:${String(34 + Math.floor(t * 1.5)).padStart(2, '0')}`; q('.kg').firstChild.textContent = t > 4.6 ? '62,5' : '60';
    const br2 = Math.sin((t - 5.1) * 3.1); rch.forEach((c, i) => { c.style.transform = `translateX(${(i - 3) * (br2 * 11 - 6)}px) scale(${1 + br2 * 0.05})`; });
    const r = Math.round(45 * (1 - eio(ph(t, 5.25, 6.1)))); q('.rs').textContent = `0:${String(r).padStart(2, '0')}`; q('.rb').style.width = r / 45 * 100 + '%';
    zc.set({ open: t < 6.05 ? 0.07 + 0.02 * Math.sin(t * 6) : back(ph(t, 6.05, 6.2)), x: 0, y: t > 6.05 ? -1 : 0 }); zc.el.style.transformOrigin = '50% 100%'; zc.el.style.transform = `scale(${1 + 0.02 * Math.sin(t * 5)},${1 - 0.035 * Math.sin(t * 5)})`;
    zz.forEach((z, i) => { const u = ((t * 0.9 + i * 0.5) % 1); z.style.transform = `translate(${u * 16}px,${-u * 46}px) rotate(${Math.sin(u * 6) * 12}deg)`; z.style.opacity = t < 6.05 ? Math.sin(u * Math.PI) : 0; });
  };
});
