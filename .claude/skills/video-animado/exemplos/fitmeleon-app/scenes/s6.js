import { C, scene, h, ic, chars, phone, at, tap, wave, enter, folder, figure, rep, chameleon, blink, clamp, lerp, ph, eo, eio, back, br, mix, id, rng } from '../lib.js';

/* 46–50 s · nova ficha */
scene('nova', 46, 50.5, (root, tl) => {
  root.style.background = C.bg; enter(root, tl, 540, 1700, 0.38);
  const gl = h(`<div class="fill" style="background:radial-gradient(circle at 50% 45%,rgba(255,81,64,.4),transparent 60%)"></div>`); root.append(gl); tl.from(gl, { opacity: 0, duration: 0.4 }, 1.85);
  // letreiro escrito à mão
  const hw = h(`<div class="abs hand" style="left:66px;top:92px;font-size:250px;line-height:280px;white-space:nowrap;color:#fff">nova ficha</div>`); root.append(hw); const pen = h(`<div class="abs" style="left:0;top:0">${ic('pencil', 130, C.green, 'transform:scaleX(-1) rotate(0deg)')}</div>`); root.append(pen);
  const FX = 110, FY = 590;
  const plus = h(`<div class="abs" style="left:430px;top:780px;width:220px;height:220px;border-radius:50%;background:${C.green};color:${C.bg};display:flex;align-items:center;justify-content:center">${ic('plus', 150)}</div>`);
  const dash = h(`<svg class="abs" style="left:${FX - 10}px;top:${FY - 100}px;overflow:visible" width="880" height="710"><defs><mask id="dm" maskUnits="userSpaceOnUse" x="-20" y="-20" width="920" height="760"><path class="dp" d="M10 60 Q10 20 50 20 H270 Q310 20 316 60 L322 98 H830 Q870 98 870 138 V660 Q870 700 830 700 H50 Q10 700 10 660 Z" fill="none" stroke="#fff" stroke-width="30"/></mask></defs><path d="M10 60 Q10 20 50 20 H270 Q310 20 316 60 L322 98 H830 Q870 98 870 138 V660 Q870 700 830 700 H50 Q10 700 10 660 Z" fill="#111315" stroke="#fff" stroke-width="8" stroke-dasharray="34 26" stroke-linecap="round" mask="url(#dm)"/></svg>`);
  root.append(dash, plus); const dp = dash.querySelector('.dp'), DL = dp.getTotalLength();
  tl.from(plus, { scale: 0, rotation: -180, duration: 0.4, ease: 'back.out(2)' }, 0.18); tap(root, tl, 540, 890, 0.72); tl.to(plus, { rotation: 135, scale: 1.2, duration: 0.16 }, 0.74).to(plus, { scale: 0, duration: 0.18, ease: 'power2.in' }, 0.9);
  const fo = folder({ w: 860, hgt: 600, color: C.red, tab: 'E', name: '', meta: '' }); const rear = h('<div class="abs" style="width:860px;height:600px"></div>'), hold = h('<div class="fill"></div>'), front = h('<div class="abs" style="width:860px;height:600px"></div>');
  [rear, front].forEach((n) => { n.style.left = FX + 'px'; n.style.top = FY + 'px'; }); root.append(rear, hold, front); rear.append(fo.backp); fo.el.style.left = 0; front.append(fo.el);
  const nm = h(`<div class="abs hand" style="left:${FX + 50}px;top:${FY + 150}px;font-size:138px;line-height:170px;white-space:nowrap">WOD de sábado</div>`); root.append(nm);
  // paleta: a cor escolhe a modalidade
  const PAL = [['run', C.blue, 'Corrida'], ['dumbbell', C.purple, 'Academia'], ['weight-lifter', C.red, 'Crossfit'], ['home-variant', C.green, 'Casa']]; const pal = h(`<div class="abs" style="left:110px;top:1262px;width:860px;display:flex;justify-content:space-between">${PAL.map(([i, c, n]) => `<div class="pp" style="width:200px;text-align:center"><div style="width:130px;height:130px;margin:0 auto 12px;border-radius:50%;background:${c};display:flex;align-items:center;justify-content:center">${ic(i, 76, C.bg)}</div><span style="font:600 32px SG">${n}</span></div>`).join('')}</div>`); root.append(pal); const pp = [...pal.children];
  tl.from(pp, { y: 700, duration: 0.4, stagger: 0.05, ease: 'back.out(1.5)' }, 1.0); tap(root, tl, 110 + 100 + 220 * 2, 1327, 1.8);
  tl.to(pp.filter((_, i) => i !== 2), { opacity: 0.25, scale: 0.85, duration: 0.2 }, 1.85).to(pp[2], { scale: 1.18, duration: 0.2, ease: 'back.out(3)' }, 1.82);
  const EX = [['Burpee', 'burpee', 'none', 'chest', '21'], ['Thruster', 'thruster', 'bar', 'shoulders', '15'], ['Salto na caixa', 'boxJump', 'none', 'quads', '15'], ['Swing', 'swing', 'ball', 'glutes', '9']]; const figs = [];
  const chips = EX.map(([n, m, l, mu, r], i) => { const x = i % 2 ? 552 : 48, y = i < 2 ? 1500 : 1700; const e = h(`<div class="abs" style="left:${x}px;top:${y}px;width:480px;height:182px;border-radius:44px;background:${C.card};border:3px solid ${C.border}"><div class="abs fg" style="left:16px;top:12px"></div><div class="abs t" style="left:186px;top:42px;font-size:44px;white-space:nowrap;letter-spacing:-.04em">${n}</div><div class="abs sub" style="left:186px;top:98px;font:500 36px Inter">${r} reps</div></div>`); const f = figure(m, l, mu, C.red, { w: 156, ht: 156 }); e.querySelector('.fg').append(f.el); figs.push(f); hold.append(e); return e; });
  tl.from(chips, { y: 520, duration: 0.45, stagger: 0.05, ease: 'back.out(1.3)' }, 1.3);
  tl.to(fo.front, { rotationX: -34, duration: 0.25, ease: 'back.out(2)' }, 2.05);
  chips.forEach((c, i) => { const s = 2.28 + i * 0.25, x0 = i % 2 ? 552 : 48, y0 = i < 2 ? 1500 : 1700; tl.to(c, { x: 300 - x0, duration: 0.34, ease: 'power1.inOut' }, s).to(c, { y: 420 - y0, rotation: (i % 2 ? 1 : -1) * 10, duration: 0.2, ease: 'power2.out' }, s).to(c, { y: 800 - y0, rotation: 0, scale: 0.8, duration: 0.2, ease: 'power2.in' }, s + 0.2).to(c, { autoAlpha: 0, duration: 0.01 }, s + 0.42); });
  tl.to(fo.front, { rotationX: 0, duration: 0.2, ease: 'power2.in' }, 3.42);
  const all = [rear, front, nm]; tl.to(all, { y: 130, duration: 0.4, ease: 'back.out(1.6)' }, 3.5).to(pal, { y: 900, duration: 0.35, ease: 'power2.in' }, 3.2);
  const ok = h(`<div class="abs hand" style="left:300px;top:1330px;white-space:nowrap;font-size:210px;line-height:200px;color:${C.bg};background:#fff;border-radius:50px;padding:10px 60px 46px">pronta!</div>`); root.append(ok); tl.fromTo(ok, { scale: 2.6, opacity: 0, rotation: 14 }, { scale: 1, opacity: 1, rotation: -6, duration: 0.18, ease: 'power3.in' }, 3.58);
  return (t) => {
    const w = eio(ph(t, 0.25, 1.05)), WW = 860; hw.style.clipPath = `inset(-20px ${100 - w * 100}% -20px 0)`; pen.style.transform = `translate(${60 + w * WW}px,${170 + Math.sin(w * 46) * 46}px)`; pen.style.opacity = ph(t, 0.2, 0.28) * (1 - ph(t, 1.05, 1.2));
    dp.setAttribute('stroke-dasharray', `${DL} ${DL}`); dp.setAttribute('stroke-dashoffset', DL * (1 - eio(ph(t, 0.92, 1.4)))); dash.style.opacity = t > 0.92 && t < 2.4 ? 1 : 0;
    const n = ph(t, 1.2, 1.75); nm.style.clipPath = `inset(-10px ${100 - n * 101}% -10px 0)`; nm.style.color = mix('#ffffff', C.bg, ph(t, 2.0, 2.12));
    const f = eo(ph(t, 1.85, 2.2)), cl = f >= 1 ? 'none' : `inset(${lerp(720, -90, f)}px -20px -20px -20px)`; [rear, front].forEach((x) => { x.style.clipPath = cl; x.style.visibility = t > 1.85 ? 'visible' : 'hidden'; });
    figs.forEach((x, i) => x.set(rep(t + i * 0.2, 0.8))); let k = 0; [2.62, 2.87, 3.12, 3.37].forEach((a) => { if (t > a) k = Math.exp(-(t - a) * 11); }); [rear, front, nm].forEach((x) => { x.style.translate = `0 ${k * 20}px`; });
  };
});

/* 50–54 s · perfil: a pele */
scene('perfil', 50, 54.5, (root, tl) => {
  root.style.background = '#ffffff'; enter(root, tl, 540, 1430, 0.42);
  const M = [[C.blue, 26, 'run', 'corridas'], [C.purple, 24, 'dumbbell', 'academia'], [C.red, 12, 'weight-lifter', 'crossfit'], [C.green, 10, 'home-variant', 'em casa']]; const order = M.flatMap(([c, n]) => Array(n).fill(c));
  const R = rng(21), shuf = order.map((c) => [R(), c]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pat = (s) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s * 6}" height="${s * 6}">${Array.from({ length: 36 }, (_, i) => { const x = i % 6 * s, y = Math.floor(i / 6) * s, r = s * 0.62, f = (i + Math.floor(i / 6)) % 2, q = s - 2; return `<path fill="${shuf[i]}" d="${f ? `M${x} ${y + q}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}H${x + q}V${y + q - r}A${r} ${r} 0 0 1 ${x + q - r} ${y + q}Z` : `M${x} ${y}H${x + q - r}A${r} ${r} 0 0 1 ${x + q} ${y + r}V${y + q}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + q - r}Z`}"/>`; }).join('')}</svg>`)}")`;
  const head = h(`<div class="head" style="color:${C.bg};line-height:1">sua pele<br>é só sua</div>`), hp = h(`<div class="head" style="line-height:1;-webkit-background-clip:text;color:transparent">sua pele<br>é só sua</div>`); hp.style.backgroundImage = pat(34); hp.style.backgroundClip = 'text'; root.append(head, hp);
  tl.from(head, { y: -420, duration: 0.45, ease: 'back.out(1.4)' }, 0.3);
  const CW = 880, T = 92, GX = 26, GY = 26;
  const card = h(`<div class="abs" style="left:100px;top:450px;width:${CW}px;height:1390px;border-radius:84px;background:${C.bg};box-shadow:0 50px 110px rgba(10,10,30,.35);overflow:hidden"><div class="tl abs" style="left:${GX}px;top:${GY}px;width:828px;height:736px;border-radius:60px;overflow:hidden"></div>
    <div class="abs" style="left:44px;top:660px;width:250px;height:250px;border-radius:50%;background:${C.bg}"></div><svg class="abs rg" style="left:54px;top:670px" width="230" height="230" viewBox="0 0 230 230">${M.map(([c], i) => `<circle cx="115" cy="115" r="106" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 106 / 4 - 20} 1000" transform="rotate(${i * 90 - 86} 115 115)"/>`).join('')}</svg><div class="abs" style="left:78px;top:694px;width:182px;height:182px;border-radius:50%;background:${C.card};display:flex;align-items:center;justify-content:center"><div class="av" style="width:120px;height:102px;position:relative"></div></div>
    <div class="abs gr" style="right:46px;top:796px;width:112px;height:112px;border-radius:50%;background:${C.card};border:3px solid ${C.border};display:flex;align-items:center;justify-content:center">${ic('cog-outline', 62)}</div><div class="abs t" style="left:320px;top:786px;font-size:104px">Diego</div><div class="abs" style="left:326px;top:888px;font:600 38px Inter;color:${C.blue}">camaleão corredor</div>
    <div class="abs" style="left:48px;top:964px;width:784px;display:flex">${[['72', 'atividades'], ['1.284', 'seguidores'], ['7', 'semanas']].map(([a, b]) => `<div style="flex:1"><div class="t num" style="font-size:76px;line-height:86px">${a}</div><div class="sub" style="font:500 34px Inter">${b}</div></div>`).join('')}</div>
    <div class="abs mx" style="left:48px;top:1138px;width:784px;display:flex;gap:6px">${M.map(([c, n, i, l]) => `<div style="flex:${n}"><div class="sg" style="height:104px;border-radius:22px;background:${c};display:flex;align-items:center;justify-content:center;transform-origin:0 50%">${ic(i, 58, C.bg)}</div><div class="sl" style="margin-top:12px;text-align:center"><div class="t num" style="font-size:48px">${n}</div><div class="sub" style="font:500 25px Inter;margin-top:4px;white-space:nowrap">${l}</div></div></div>`).join('')}</div>
    <div class="sh fill" style="background:linear-gradient(105deg,transparent 42%,rgba(255,255,255,.34) 50%,transparent 58%)"></div></div>`); root.append(card); gsap.set(card, { transformPerspective: 2200 });
  const av = chameleon({ size: 120, color: C.blue, bg: C.card }); card.querySelector('.av').append(av.el);
  const tl0 = card.querySelector('.tl'); const tiles = shuf.map((c, i) => { const x = i % 9, y = Math.floor(i / 9), n = h(`<div class="abs" style="left:${x * T}px;top:${y * T}px;width:${T - 5}px;height:${T - 5}px;border-radius:${(x + y) % 2 ? '62% 0 62% 0' : '0 62% 0 62%'}"></div>`); tl0.append(n); return { n, x, y, c, d: Math.hypot(x - 4, y - 3.5) }; });
  tl.fromTo(card, { y: 1700, rotationY: -190, rotationZ: 8 }, { y: 0, rotationY: 0, rotationZ: 0, duration: 0.85, ease: 'back.out(1.15)' }, 0.2);
  tl.from(card.querySelectorAll('.sg'), { scaleX: 0, duration: 0.4, stagger: 0.08, ease: 'power3.out' }, 2.35).from(card.querySelectorAll('.sl'), { opacity: 0, y: 20, duration: 0.3, stagger: 0.08 }, 2.5);
  tap(root, tl, 878, 1302, 3.86); tl.to(card.querySelector('.gr'), { rotation: 120, duration: 0.4, ease: 'power2.out' }, 3.88);
  const sh = card.querySelector('.sh');
  return (t) => {
    hp.style.clipPath = `inset(-20px ${100 - 104 * eio(ph(t, 0.9, 1.7))}% -20px -20px)`; hp.style.backgroundPosition = `${-t * 40}px ${t * 26}px`; hp.style.visibility = t > 0.9 ? 'visible' : 'hidden';
    tiles.forEach((q, i) => { const s = 0.75 + q.d * 0.075, a = back(ph(t, s, s + 0.3), 2.2), f = ph(t, 2.05 + (q.x + q.y) * 0.035, 2.4 + (q.x + q.y) * 0.035); const k = Math.abs(Math.cos(f * Math.PI)); q.n.style.background = f > 0.5 ? order[i] : q.c; q.n.style.transform = `scale(${a}) scaleX(${f > 0 && f < 1 ? k : 1}) rotate(${(1 - clamp(a)) * 120}deg)`; });
    if (t > 1.05) gsap.set(card, { rotationY: Math.sin((t - 1.05) * 1.9) * 9, rotationX: Math.sin((t - 1.05) * 1.3) * -4 });
    sh.style.transform = `translateX(${lerp(-900, 900, eio(ph(t, 1.1, 2.0)))}px)`; av.set({ open: blink(t, [1.5, 2.9]), x: Math.sin(t * 1.9 - 2), y: -0.3 });
  };
});
