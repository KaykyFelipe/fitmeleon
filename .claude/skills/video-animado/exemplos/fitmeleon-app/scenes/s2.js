import { C, scene, h, ic, chars, phone, at, tap, wave, enter, chameleon, blink, flame, FLAME_PATH, clamp, lerp, ph, eo, eio, back, br, mix, id } from '../lib.js';

/* Caracol do rabo: caule + espiral. Devolve pontos do começo (fora) ao centro. */
function coil(cx, cy, r0, r1, turns, stem) {
  const p = []; const a0 = 0.12;
  for (let i = 0; i <= 26; i++) { const u = i / 26; p.push([cx + r0 * Math.cos(a0) + (1 - u) ** 2 * 26, cy + r0 * Math.sin(a0) + stem * (1 - u)]); }
  const N = 260; for (let i = 1; i <= N; i++) { const u = i / N, a = a0 - u * turns * 2 * Math.PI, r = lerp(r0, r1, u ** 0.92); p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return p;
}
export const pathOf = (p) => 'M' + p.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L');
/** Pata de camaleão: dois grupos de dedos. */
export const paw = (x, y, a, s, c, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 11C-1 4 -7 0 -8 -8M0 11C0 3 -2 -3 -2.6 -10M0 11C1 4 6 1 8 -6" fill="none" stroke="${c}" stroke-width="4.6" stroke-linecap="round"/></g>`;

/* 8–14 s · Hoje: passos e calorias */
scene('hoje', 8, 14.5, (root, tl) => {
  root.style.background = C.green; enter(root, tl, 640, 520, 0.42);
  // título: cada palavra é um passo
  const head = h(`<div class="head">${chars('cada passo\npinta o dia')}</div>`); root.append(head);
  const steps = h(`<svg class="fill" width="1080" height="1920">${[0, 1, 2, 3, 4, 5, 6].map((i) => paw(120 + i * 140, i % 2 ? 92 : 62, 82, 2.4, C.bg, 'st')).join('')}</svg>`); root.append(steps);
  const st = [...steps.querySelectorAll('.st')]; const hc = [...head.querySelectorAll('.ch')];
  tl.from(hc, { yPercent: 70, opacity: 0, rotation: (i) => (i % 2 ? 14 : -14), duration: 0.32, stagger: 0.035, ease: 'back.out(2.4)' }, 0.42);

  const P = coil(150, 152, 108, 14, 2.6, 128), d = pathOf(P); const grad = id('g');
  const marks = []; const L = P.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), 0);
  { let acc = 0, next = 12; for (let i = 1; i < P.length - 6; i++) { const [a, b] = [P[i - 1], P[i]]; acc += Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc >= next) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]); const s = marks.length % 2 ? 1 : -1; marks.push([b[0] - Math.sin(an) * 5 * s, b[1] + Math.cos(an) * 5 * s, an * 180 / Math.PI + 90, acc / L]); next += 25; } } }
  const ph1 = phone(`
    <img src="assets/fitmeleon-logotipo-branco.png" style="position:absolute;left:20px;top:66px;width:132px">
    <div class="abs" style="right:18px;top:54px;width:42px;height:42px;border-radius:50%;background:conic-gradient(${C.blue} 0 25%,${C.purple} 0 50%,${C.red} 0 75%,${C.green} 0);padding:3px"><div style="width:100%;height:100%;border-radius:50%;background:${C.card};border:2px solid ${C.bg};display:flex;align-items:center;justify-content:center;font:700 16px SG">D</div></div>
    <div class="abs t" style="left:20px;top:112px;font-size:31px">Bom dia, Diego</div>
    <div class="card sc" style="left:16px;top:160px;width:358px;height:392px">
      <div class="abs" style="left:18px;top:16px;font:600 19px SG">Passos</div><div class="abs sub" style="right:18px;top:19px;font:500 13px Inter">meta 10 mil</div>
      <svg class="abs" style="left:18px;top:24px;overflow:visible" width="322" height="290" viewBox="0 0 300 290"><path d="${d}" fill="none" stroke="${C.line}" stroke-width="25" stroke-linecap="round"/><path class="pr" d="${d}" fill="none" stroke="${C.green}" stroke-width="25" stroke-linecap="round" stroke-dasharray="${L} ${L}"/>${marks.map((m) => paw(m[0], m[1], m[2], 0.62, C.bg, 'mk')).join('')}</svg>
      <div class="abs t num cnt" style="left:18px;bottom:20px;font-size:62px">0</div><div class="abs sub" style="right:18px;bottom:26px;font:500 15px Inter;text-align:right">7,4 km<br>a pé hoje</div></div>
    <div class="card kc" style="left:16px;top:566px;width:173px;height:176px"><div class="abs" style="left:16px;top:14px;font:600 16px SG">Calorias</div><div class="abs fl" style="left:52px;top:42px"></div><div class="abs t" style="left:16px;bottom:14px;font-size:27px">612 <span style="font:500 13px Inter;letter-spacing:0" class="sub">kcal</span></div></div>
    <div class="card" style="left:201px;top:566px;width:173px;height:176px"><div class="abs" style="left:16px;top:14px;font:600 16px SG">Treino</div><svg class="abs" style="left:16px;top:52px" width="140" height="62" viewBox="0 0 100 50"><path class="rt" d="M6 40 C20 10 34 46 50 28 C66 10 74 40 94 10" fill="none" stroke="${C.blue}" stroke-width="5" stroke-linecap="round" stroke-dasharray="140 140"/></svg><div class="abs t" style="left:16px;bottom:14px;font-size:27px">8,2 <span style="font:500 13px Inter;letter-spacing:0" class="sub">km</span></div></div>`, 0);
  root.append(ph1); const mini = flame(66); ph1.querySelector('.fl').append(mini);
  tl.fromTo(ph1, { y: 716 + 1500, rotationX: 38, rotationZ: -9 }, { y: 716, rotationX: 0, rotationZ: 0, duration: 0.8, ease: 'back.out(1.15)' }, 0.18)
    .to(ph1, { scale: 2.32, y: 716 + 330, duration: 0.7, ease: 'power3.inOut' }, 1.15)
    .to(ph1, { scale: 1.74, y: 716, duration: 0.5, ease: 'power3.inOut' }, 3.42);
  const stamp = h(`<div class="abs hand" style="left:140px;top:1330px;width:800px;white-space:nowrap;text-align:center;font-size:168px;color:${C.bg};background:#fff;border-radius:40px;padding:20px 0 34px">meta batida!</div>`); root.append(stamp);
  tl.fromTo(stamp, { scale: 2.6, opacity: 0, rotation: 6 }, { scale: 1, opacity: 1, rotation: -7, duration: 0.22, ease: 'power3.in' }, 2.8).to(stamp, { scale: 0.7, opacity: 0, y: -80, duration: 0.2, ease: 'power2.in' }, 3.5);
  const conf = Array.from({ length: 26 }, (_, i) => { const n = h(`<div class="abs" style="left:540px;top:1000px;width:${34 + (i * 7) % 34}px;height:${34 + (i * 7) % 34}px;background:${['#fff', C.bg, C.bg, '#fff', C.blue, C.orange][i % 6]};border-radius:0 62% 0 62%"></div>`); root.append(n); return { n, a: i * 2.399, v: 900 + (i * 137) % 900 }; });

  /* calorias: o cartão salta do celular e vira o quadro inteiro */
  tap(root, tl, ...at(102, 654), 4.0);
  const s2 = h('<div class="fill"></div>'); root.append(s2); const ov = wave(s2, tl, C.orange, ...at(102, 654), 4.02, 0.42);
  const hd2 = h(`<div class="head">${chars('caloria\nvira chama')}</div>`); s2.append(hd2);
  const cid = id('cf');
  const big = h(`<div class="abs" style="left:540px;top:1130px;width:0;height:0"><svg class="abs" style="left:-440px;top:-560px;overflow:visible" width="880" height="1056" viewBox="0 0 100 120"><defs><clipPath id="${cid}"><path d="${FLAME_PATH}"/></clipPath><linearGradient id="${cid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd35c"/><stop offset=".5" stop-color="#ff9d2e"/><stop offset="1" stop-color="#ff5140"/></linearGradient></defs>
     <path d="${FLAME_PATH}" fill="${C.bg}"/><g clip-path="url(#${cid})"><path class="w1" fill="#ffd35c" opacity=".5"/><path class="w2" fill="url(#${cid}g)"/></g><path d="${FLAME_PATH}" fill="none" stroke="${C.bg}" stroke-width="3.4" stroke-linejoin="round"/></svg>
     <div class="abs t num k" style="left:-440px;width:880px;top:75px;text-align:center;font-size:260px;color:#fff">0</div><div class="abs" style="left:-440px;width:880px;top:315px;text-align:center;font:600 60px SG;color:#fff">kcal</div></div>`); s2.append(big);
  tl.set([hd2, big], { autoAlpha: 0 }, 0).set([hd2, big], { autoAlpha: 1 }, 4.3)
    .fromTo(big, { scale: 0.2, x: at(102, 654)[0] - 540, y: at(102, 654)[1] - 1130 }, { scale: 1, x: 0, y: 0, duration: 0.55, ease: 'back.out(1.5)', immediateRender: false }, 4.14)
    .fromTo(hd2.querySelectorAll('.ch'), { yPercent: 120, scaleY: 2.2, opacity: 0, transformOrigin: '50% 100%' }, { yPercent: 0, scaleY: 1, opacity: 1, duration: 0.4, stagger: 0.03, ease: 'back.out(2)' }, 4.42);
  const mk = [...ph1.querySelectorAll('.mk')], pr = ph1.querySelector('.pr'), cnt = ph1.querySelector('.cnt'), rt = ph1.querySelector('.rt'), w1 = big.querySelector('.w1'), w2 = big.querySelector('.w2'), k = big.querySelector('.k'), kch = [...hd2.querySelectorAll('.ch')], svgf = big.querySelector('svg');
  const wv = (lv, f, a, ph0) => { let s = `M-4 124 L-4 ${lv}`; for (let x = -4; x <= 104; x += 3) s += `L${x} ${(lv + Math.sin(x * f + ph0) * a).toFixed(2)}`; return s + 'L104 124Z'; };
  return (t) => {
    st.forEach((n, i) => n.setAttribute('opacity', ph(t, 0.4 + i * 0.12, 0.45 + i * 0.12) * (1 - ph(t, 1.2, 1.4))));
    const p = eio(ph(t, 1.3, 2.8)) * 0.985; pr.setAttribute('stroke-dashoffset', L * (1 - p)); pr.style.opacity = p > 0.002 ? 1 : 0;
    mk.forEach((n, i) => { const m = marks[i][3], on = ph(p, m, m + 0.02); n.setAttribute('opacity', on ? 1 : 0.0); });
    cnt.textContent = br(p / 0.985 * 10042);
    const hit = ph(t, 2.8, 3.1); pr.setAttribute('stroke', t > 2.8 ? mix('#ffffff', C.green, hit) : C.green);
    rt.setAttribute('stroke-dashoffset', 140 * (1 - eio(ph(t, 0.9, 1.7)))); mini.style.transformOrigin = '50% 100%'; mini.style.transform = `scaleY(${1 + 0.05 * Math.sin(t * 5)}) rotate(${Math.sin(t * 5) * 1.6}deg)`;
    conf.forEach(({ n, a, v }) => { const u = t - 2.82; n.style.display = u > 0 && u < 1.3 ? 'block' : 'none'; n.style.transform = `translate(${Math.cos(a) * v * eo(clamp(u / 1.1))}px,${Math.sin(a) * v * eo(clamp(u / 1.1)) + 700 * u * u}px) rotate(${a * 90 + u * 300}deg)`; });
    const q = eio(ph(t, 4.6, 5.75)), lv = lerp(122, 26, q), am = 2.6 * (1 - ph(t, 5.6, 6.3)) + 0.7; w1.setAttribute('d', wv(lv - 2.5, 0.12, am, t * 7)); w2.setAttribute('d', wv(lv, 0.1, am, -t * 9 + 1)); k.textContent = br(q * 612);
    svgf.style.transformOrigin = '50% 90%'; svgf.style.transform = `scale(${1 + 0.012 * Math.sin(t * 9)},${1 + 0.022 * Math.sin(t * 9 + 1)}) rotate(${Math.sin(t * 6) * 0.9}deg)`;
    kch.forEach((c, i) => { if (i > 6 && t > 5.2) c.style.color = '#0b0c0d'; });
  };
});
