import { C, scene, h, ic, chars, phone, at, tap, wave, enter, chameleon, blink, clamp, lerp, ph, eo, eio, back, mix } from '../lib.js';

const EYE = [658, 0]; const LT = 560; // topo do logo final
const eyeY = LT + (415 - 280) * 900 / 824, eyeX = 90 + (620 - 100) * 900 / 824;

/* 54–57 s · configurações com olhos no lugar das chaves */
scene('config', 54, 57, (root, tl) => {
  root.style.background = C.green; enter(root, tl, 878, 1302, 0.42);
  const fx = h('<div class="fill"></div>'); root.append(fx);
  const head = h(`<div class="head">${chars('some quando\nquiser')}</div>`); root.append(head); const hc = [...head.querySelectorAll('.ch')]; tl.from(hc, { opacity: 0, duration: 0.25, stagger: { each: 0.025, from: 'random' } }, 0.35);
  const ROW = [['palette', 'Cor do app', 'Muda com o treino', -1], ['bell-ring-outline', 'Lembretes', 'Na sua hora de treinar', 0.72], ['heart-pulse', 'Saúde do celular', 'Passos, percurso, calorias', 1.0], ['incognito', 'Modo camuflagem', 'Só seguidores veem você', 1.52]];
  const p = phone(`<div class="abs t" style="left:16px;top:66px;font-size:31px;display:flex;align-items:center;gap:4px">${ic('chevron-left', 36)}Configurações</div>
    ${ROW.map(([i, a, b], k) => `<div class="card" style="left:16px;top:${128 + k * 112}px;width:358px;height:100px"><div class="abs" style="left:16px;top:27px;width:46px;height:46px;border-radius:14px;background:${C.border};display:flex;align-items:center;justify-content:center">${ic(i, 26)}</div><div class="abs" style="left:76px;top:27px;font:600 19px SG;white-space:nowrap;letter-spacing:-.02em">${a}</div><div class="abs sub" style="left:76px;top:53px;font:400 13.5px Inter;white-space:nowrap">${b}</div><div class="tg abs" style="right:14px;top:28px;width:78px;height:44px;border-radius:22px"><div class="th abs" style="top:4px;width:36px;height:36px;border-radius:50%;background:${C.bg};overflow:hidden"><div class="pu abs" style="left:9px;top:9px;width:18px;height:18px;border-radius:50%"></div><div class="ld abs" style="left:6px;top:16px;width:24px;height:4px;border-radius:2px;background:${C.sub}"></div></div></div></div>`).join('')}
    <div class="card" style="left:16px;top:590px;width:358px;height:150px;overflow:hidden"><div class="abs t" style="left:18px;top:24px;font-size:25px">Seus dados</div><div class="abs sub" style="left:18px;top:60px;width:210px;font:400 15px/21px Inter">Peso, sono e batimentos são sempre privados.</div><div class="abs cc" style="right:18px;top:28px;width:110px;height:94px"></div></div>`, 4); root.append(p);
  const cc = chameleon({ size: 110, color: C.green, bg: C.card }); p.querySelector('.cc').append(cc.el);
  tl.fromTo(p, { y: 716 + 1500, rotationZ: -8 }, { y: 716, rotationZ: 0, duration: 0.55, ease: 'back.out(1.1)' }, 0.08);
  const cx = 330, rowY = (k) => 128 + k * 112 + 50; [1, 2, 3].forEach((k) => tap(root, tl, ...at(cx, rowY(k)), ROW[k][3]));
  wave(fx, tl, C.bg, ...at(cx, rowY(3)), 1.6, 0.5);
  tl.to(p, { opacity: 0, duration: 0.4 }, 1.72).to(hc, { opacity: 0, duration: 0.12, stagger: { each: 0.02, from: 'random' } }, 1.68);
  const dot = h(`<div class="abs" style="left:0;top:0;width:0;height:0"><div class="abs dd" style="left:-26.2px;top:-26.2px;width:52.4px;height:52.4px;border-radius:50%;background:${C.green}"></div></div>`); root.append(dot);
  const tg = [...p.querySelectorAll('.tg')], [sx, sy] = at(374 - 14 - 78 + 38 + 18 + 1, rowY(3));
  return (t) => {
    tg.forEach((g, k) => { const s = ROW[k][3], v = s < 0 ? 1 : back(ph(t, s, s + 0.22), 1.6), on = clamp(v); g.style.background = mix(C.border, C.green, on); const th = g.children[0]; th.style.left = 4 + v * 34 + 'px'; th.children[0].style.background = mix(C.card, C.green, on); th.children[0].style.transform = `translate(${on * 3}px,${-on * 3}px) scaleY(${on})`; th.children[1].style.opacity = 1 - on; });
    cc.set({ open: t > 1.55 ? 1 : blink(t, [0.9]), x: 0.6, y: -1, color: mix(C.green, C.card, ph(t, 1.54, 1.75)) });
    dot.style.opacity = t > 1.68 ? 1 : 0; const u = eio(ph(t, 1.95, 2.6)), x = lerp(sx + 3 * 1.74, eyeX + 9.8, u), y = lerp(sy - 3 * 1.74, eyeY - 9.8, u) - Math.sin(u * Math.PI) * 130; const k = lerp(18 * 1.74 / 52.4, 1, u), b = blink(t, [1.86, 2.72]); dot.style.transform = `translate(${x}px,${y}px) scale(${k},${k * b})`;
  };
});

/* 57–60 s · assinatura */
scene('final', 57, 60.1, (root, tl) => {
  root.style.background = C.bg; const gl = h('<div class="fill"></div>'); root.append(gl);
  const box = h(`<div class="abs" style="left:90px;top:${LT}px;width:900px;height:507px"></div>`); root.append(box); const cam = chameleon({ size: 900, plates: true }); box.append(cam.el); const q = (s) => cam.el.querySelector(s);
  const wm = h('<div class="abs" style="left:290px;top:1650px;width:500px;height:69px"><img src="assets/fitmeleon-logotipo-branco.png" width="500"></div>'); root.append(wm);
  const tt = h(`<div class="abs t" style="left:0;width:1080px;top:1150px;text-align:center;font-size:110px;white-space:nowrap">${['Seu', 'treino', 'tem', 'cor.'].map((w) => `<span class="ch" style="margin:0 14px">${w}</span>`).join('')}</div>`); root.append(tt); const w = [...tt.children];
  const hand = h(`<div class="abs hand" style="left:0;width:1080px;top:1290px;text-align:center"><span class="hh" style="display:inline-block;font-size:182px;line-height:200px;padding:0 20px">mostra a sua</span></div>`); root.append(hand); const hh = hand.firstChild;
  root.append(h(`<svg class="abs" style="left:215px;top:1484px" width="650" height="91" viewBox="0 0 208 29"><path class="ul" d="M4 22 C50 13 120 13 172 20 C196 23 206 12 197 6 C189 1 180 8 185 13 C188 16 192 14 191 11" fill="none" stroke-width="4.4" stroke-linecap="round"/></svg>`)); const ul = root.querySelector('.ul'), L = ul.getTotalLength();
  const CY = [C.blue, C.purple, C.red, C.orange, C.green];
  return (t) => {
    const i = Math.min(4, Math.floor(t / 0.25)), c = CY[i], a = back(ph(t, 0, 0.26), 2), b = back(ph(t, 0.04, 0.3), 2);
    const at0 = (g, k) => q(g).setAttribute('transform', `translate(${g === '.lr' ? '620 415' : '505 590'}) scale(${k}) translate(${g === '.lr' ? '-620 -415' : '-505 -590'})`); at0('.lr', a); at0('.ll', b);
    const s = ph(t, 0.3, 0.5) ** 3; q('.pl').setAttribute('transform', `translate(${-700 * (1 - s)} 0)`); q('.pr').setAttribute('transform', `translate(${700 * (1 - s)} 0)`); const hit = t > 0.5 ? Math.exp(-(t - 0.5) * 8) : 0;
    box.style.transform = `translateY(${Math.sin((t - 0.5) * 60) * 16 * hit}px) scale(${1 + hit * 0.06})`; cam.set({ color: c, x: t < 1.3 ? 0.41 : lerp(0.41, 0, eo(ph(t, 1.3, 1.45))), y: t < 1.3 ? -0.41 : lerp(-0.41, 1, eo(ph(t, 1.3, 1.45))), open: blink(t, [2.35]) });
    gl.style.background = `radial-gradient(circle at 50% 42%,${c}40,transparent 58%)`;
    w.forEach((n, k) => { const u = ph(t, 0.62 + k * 0.125, 0.86 + k * 0.125); n.style.opacity = clamp(u * 3); n.style.transform = `translateY(${(1 - back(u, 2)) * 90}px)`; n.style.color = mix(CY[k], '#ffffff', k === 3 ? 0 : ph(t, 1.1, 1.4)); }); if (t > 1.0) w[3].style.color = c === C.green ? C.green : c;
    hh.style.clipPath = `inset(-10px ${100 - 100 * ph(t, 1.25, 1.75)}% -10px 0)`; ul.setAttribute('stroke', c); ul.setAttribute('stroke-dasharray', `${L} ${L}`); ul.setAttribute('stroke-dashoffset', L * (1 - eio(ph(t, 1.7, 2.15)))); ul.style.opacity = t > 1.71 ? 1 : 0;
    const v = eo(ph(t, 2.0, 2.3)); wm.style.opacity = v; wm.style.transform = `translateY(${(1 - v) * 40}px)`;
  };
});
