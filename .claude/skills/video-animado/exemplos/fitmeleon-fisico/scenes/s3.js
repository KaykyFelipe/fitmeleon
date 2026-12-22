// 13,1 a 16,3 s · aperta, larga o celular, treina · 16,3 a 19,6 s · a corrida vira traço no mapa · 19,6 a 21,2 s · FÍSICO levantado do chão
import { C, W, H, BATIDA as B, SOM, scene, h, ic, phone, figure, tap, chars, rep, ph, eo, eio, back, clamp, lerp, mix, rapido, evento, br } from '../lib.js';
import { K, neon, falha, pulso, parede } from '../neon.js';
import { boneco } from '../boneco.js';
import { percurso, chao3d } from '../percurso.js';
const titulo = (s, y, tam = 150, cor = '#fff') => h(`<div class="abs t" style="left:0;top:${y}px;width:1080px;text-align:center;font-size:${tam}px;line-height:1;color:${cor}">${chars(s)}</div>`);
const SERIES = [['Supino reto', '4 × 10', '40 kg', 'bench', 'bar', 'chest'], ['Supino inclinado', '3 × 10', '30 kg', 'incline', 'bar', 'chest'], ['Tríceps na polia', '3 × 12', '25 kg', 'pushdown', 'none', 'triceps']];
scene('treino', K(8) - 0.02, K(10) + 0.02, (root, tl) => {
  const T0 = K(8) - 0.02, n = neon({ chao: 0 }), TOQUE = K(8, 2), CAI = K(9), CH = 1360; const bg = parede(), lav = h('<div class="fill"></div>'); root.append(bg, lav);
  const p = phone(`<div class="lista fill"><div class="abs" style="left:14px;top:62px">${ic('chevron-left', 34)}</div><div class="abs t" style="left:52px;top:64px;font-size:28px">Peito e tríceps</div><div class="abs" style="left:20px;top:110px;font:500 15px Inter;color:${C.sub}">3 exercícios · 48 min</div>
    ${SERIES.map(([a, b, c], i) => `<div class="card it" style="left:16px;top:${148 + i * 138}px;width:358px;height:124px"><div class="abs fg" style="left:12px;top:12px;width:100px;height:100px;border-radius:18px;background:#0b0c0d;overflow:hidden"></div><div class="abs" style="left:128px;top:22px;font:600 20px SG">${a}</div><div class="abs" style="left:128px;top:56px;font:500 15px Inter;color:${C.sub}">${b}</div><div class="abs t" style="left:128px;top:82px;font-size:22px;color:${C.purple}">${c}</div></div>`).join('')}
    <div class="bt" style="position:absolute;left:16px;top:592px;width:358px;height:96px;border-radius:48px;background:${C.purple};display:flex;align-items:center;justify-content:center;gap:8px;font:700 30px SG;color:#0b0c0d">${ic('play', 42, '#0b0c0d')}Iniciar treino</div></div>`, 1);
  const figs = SERIES.map(([, , , mv, ld, mu], i) => { const f = figure(mv, ld, mu, C.purple, { w: 100, ht: 100 }); p.querySelectorAll('.fg')[i].append(f.el); return f; });
  const conta = h(`<div class="abs" style="left:12px;top:12px;width:390px;height:844px;border-radius:54px;overflow:hidden;background:${C.purple};color:#0b0c0d;z-index:30"><div class="abs t rr" style="left:0;width:390px;top:200px;text-align:center;font-size:300px">1</div><div class="abs" style="left:0;width:390px;top:560px;text-align:center;font:600 34px SG">de 10</div></div>`); p.append(conta);
  gsap.set(p, { x: 540 - 207, y: 1300 - 434, scale: 1.62 }); const pp = h('<div class="fill" style="perspective:2200px;perspective-origin:50% 30%"></div>'); pp.append(p); root.append(pp, n.el);
  const t1 = titulo('Aperta.', 300, 210), t2 = titulo('Larga.', 300, 210), t3 = titulo('Treina.', 300, 210, C.purple); root.append(t1, t2, t3); const dedo = h('<div class="fill"></div>'); root.append(dedo); tap(dedo, tl, 540, 1300 + (640 + 12 - 434) * 1.62, TOQUE - T0);
  for (const [e, a, z] of [[t1, K(8), CAI], [t2, CAI, K(9, 2)], [t3, K(9, 2), 99]]) { tl.from(e.querySelectorAll('.ch'), { y: 90, opacity: 0, scaleY: 1.8, transformOrigin: '50% 100%', duration: 0.24, stagger: 0.012, ease: 'back.out(2)' }, a - T0 + 0.02); if (z < 99) tl.to(e, { opacity: 0, y: e === t2 ? 700 : -60, scaleY: e === t2 ? 0.3 : 1, duration: e === t2 ? 0.16 : 0.1, ease: 'power2.in' }, z - T0 - (e === t2 ? 0.1 : 0.08)); }
  rapido(T0, T0 + 0.3); rapido(TOQUE, TOQUE + 0.3); rapido(CAI - 0.05, K(10)); const ROD = 'M66 0H348A66 66 0 0 1 414 66V802A66 66 0 0 1 348 868H66A66 66 0 0 1 0 802V66A66 66 0 0 1 66 0Z', bt = p.querySelector('.bt'); const rr = conta.querySelector('.rr');
  return (t, T) => {
    const ent = eo(ph(t, 0, 0.26)), c = ph(T, CAI, CAI + 0.3), q = c ** 2, bq = T > CAI + 0.3 ? Math.abs(Math.sin((T - CAI - 0.3) * 13)) * 60 * Math.exp(-(T - CAI - 0.3) * 9) : 0; figs.forEach((f, i) => f.set(rep(T - i * 0.1, 2 * B)));
    const on = eo(ph(T, TOQUE, TOQUE + 0.28)); conta.style.clipPath = `circle(${on * 900}px at 195px 640px)`; bt.style.scale = 1 - 0.08 * pulso(T, TOQUE, 9) + 0.03 * SOM.bumbo(T);
    const reps = T < CAI ? 1 : 1 + Math.floor((T - CAI) / (B * 1) + 1e-6); rr.textContent = reps; rr.style.transform = `scale(${1 + 0.18 * pulso(T, K(9) + (reps - 1) * B, 9)})`; rr.parentNode.style.background = mix(C.purple, '#ffffff', 0.35 * pulso(T, K(9) + (reps - 1) * B, 8));
    p.style.transform = `translate(${540 - 207}px,${lerp(1300 + (1 - ent) * 900, 1545, q) - 434 - bq}px) rotateX(${lerp((1 - ent) * 40, 76, q)}deg) rotateZ(${lerp((1 - ent) * -14, 24, q)}deg) scale(${lerp(1.62, 1.15, q)})`;
    const l = ph(T, CAI + 0.22, CAI + 0.45); n.limpa(); if (q < 0.02) { const m = p.style.transform; n.tubo(ROD, { cor: C.purple, lw: 9, vidro: 0, luz: ent > 0.98 ? 0.8 + 0.3 * SOM.bumbo(T) : 0, m: [1.62, 0, 0, 1.62, 540 - 207 * 1.62, 1300 - 434 * 1.62] }); }
    lav.style.background = l ? `radial-gradient(70% 34% at 50% 80%,${C.purple}${Math.round(150 * l * (0.7 + 0.3 * SOM.bumbo(T))).toString(16).padStart(2, '0')},transparent 75%),radial-gradient(70% 40% at 50% 52%,${C.purple}30,transparent 75%)` : `radial-gradient(80% 46% at 50% 62%,${C.purple}55,transparent 75%)`;
    if (l) { const f = (T - K(9)) / B, fa = Math.sin(((f + 0.5) % 1) * Math.PI) ** 1; for (const k of [2, 1]) boneco(n, 'bench', 'chest', Math.sin((((f + 0.5 - k * 0.12) % 1 + 1) % 1) * Math.PI), { x: 540, y: CH, s: 6.3, cor: C.purple, luz: (0.42 - k * 0.12) * l, eco: 1, lw: 11 }); boneco(n, 'bench', 'chest', fa, { x: 540, y: CH, s: 6.3, cor: C.purple, corpo: '#ffffff', lw: 18, carga: 'bar', luz: l * falha(T, CAI + 0.22, 1) }); }
    n.fecha({ T }); root.style.opacity = ph(t, 0, 0.05);
  };
});

/* percurso em volta do lago, em três dimensões */
export const LAGO = percurso([[0, 0], [1.2, 1.3], [1.0, 3.0], [-0.4, 4.2], [-0.2, 6.0], [1.6, 7.0], [3.8, 6.6], [5.2, 7.8], [7.2, 7.4], [8.0, 5.6], [7.2, 4.0], [7.6, 2.2], [6.2, 0.7], [4.2, 1.0], [2.8, -0.4], [1.2, -0.9]]);
scene('corrida', K(10) - 0.02, K(12) + 0.02, (root, tl) => {
  const T0 = K(10) - 0.02, n = neon(), bg = h(`<div class="fill" style="background:linear-gradient(#050608,#0a1020 45%,#070a12)"></div>`); root.append(bg, n.el, h('<div class="fill" style="background:linear-gradient(#050608 15%,#050608d0 25%,transparent 34%)"></div>')); const t1 = titulo('Cada volta\nvira traço.', 262, 140); root.append(t1); tl.from(t1.querySelectorAll('.ch'), { x: -120, skewX: 30, opacity: 0, duration: 0.3, stagger: 0.014, ease: 'back.out(1.6)' }, 0.1);
  const cd = h(`<div class="abs" style="left:60px;top:1400px;width:960px;height:262px;border-radius:56px;background:${C.card}f2;border:3px solid ${C.border}"><div class="abs" style="left:44px;top:34px;width:92px;height:92px;border-radius:26px;background:${C.blue}2e;display:flex;align-items:center;justify-content:center">${ic('run', 60, C.blue)}</div><div class="abs" style="left:160px;top:36px;font:600 44px SG">Volta no lago do Ibira</div><div class="abs" style="left:160px;top:88px;font:500 32px Inter;color:${C.sub}">Corrida · Hoje</div>
    ${[['km', 44, C.blue], ['min', 312, '#fff'], ['/km', 668, '#fff']].map(([u, x, c]) => `<div class="abs" style="left:${x}px;top:150px;white-space:nowrap"><span class="t num vv" style="font-size:74px;color:${c}"></span><span style="font:500 32px Inter;color:${C.sub};margin-left:12px">${u}</span></div>`).join('')}</div>`); root.append(cd); tl.from(cd, { y: 560, duration: 0.45, ease: 'back.out(1.3)' }, 0.12); const v = [...cd.querySelectorAll('.vv')];
  rapido(T0, K(12)); const R = Array.from({ length: 13 }, (_, i) => i - 2);
  return (t, T) => {
    const u = eio(ph(T, K(10) + 0.05, K(11, 2.6))) * 0.999, cima = eio(ph(T, K(11, 1), K(11, 3.2))), [cx, cz] = LAGO.em(u);
    const g = chao3d(n, { giro: lerp(0.5 * Math.sin(u * 5.4) + 0.35, 0, cima), alvo: [lerp(cx, 3.9, cima), lerp(cz, 3.4, cima)], inc: lerp(0.62, 1.42, cima), dist: lerp(4.2, 16, cima), y: lerp(1090, 985, cima) });
    n.limpa(); const rua = { cor: '#3a5a92', vidro: 0, nucleo: 0, brilho: 0.18, lw: 3, luz: 0.55 }; for (const i of R) { const j = Math.sin(i * 12.9) * 0.3; g.reta([i * 1.0 + j, -4], [i * 1.0 - j, 12], rua, 20); g.reta([-5, i * 1.0 - j], [13, i * 1.0 + j], rua, 20); }
    g.caminho(LAGO, 0, 1, { cor: '#6d87b8', vidro: 0, nucleo: 0, brilho: 0.1, lw: 5, luz: 0.35 }); if (u > 0.004) g.caminho(LAGO, 0, u, { cor: C.blue, vidro: 0, lw: lerp(24, 17, cima), brilho: 1.3 });
    for (let k = 1; k <= 8; k++) { const q = k / 8.2; if (u < q) continue; const b0 = g.ponto(...LAGO.em(q)); if (!b0) continue; const r = Math.min(40, lerp(34, 22, cima) * b0[2] / 300); n.tubo(`M${b0[0]} ${b0[1]}v${-r * 2.6}`, { cor: '#ffffff', lw: 5, vidro: 0, brilho: 0.4 }); if (r > 14) n.texto(String(k), b0[0], b0[1] - r * 3.1, r * 2.6, { cor: '#ffffff', lw: 5, vidro: 0, brilho: 0.4, cheio: 1 }); }
    const w = g.ponto(cx, cz); if (w) { const pu = 1 + 0.25 * SOM.bumbo(T); n.tubo(`M${w[0] - 20 * pu} ${w[1]}a${20 * pu} ${20 * pu} 0 1 0 ${40 * pu} 0a${20 * pu} ${20 * pu} 0 1 0 ${-40 * pu} 0`, { cor: '#ffffff', lw: 16, vidro: 0, brilho: 2 }); if (cima < 0.9) boneco(n, 'run', 'quads', rep(T, B * 0.9), { x: w[0], y: w[1] - 6, s: 2.7 * (1 - cima * 0.6), cor: C.blue, corpo: '#ffffff', lw: 11 * (1 - cima * 0.5), luz: 1 - ph(cima, 0.5, 0.9) }); }
    n.fecha({ T, longe: 1.1 }); const km = 8.2 * u, s = Math.round(km * 329); v[0].textContent = km.toFixed(1).replace('.', ','); v[1].textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; v[2].textContent = "5'29\""; root.style.opacity = ph(t, 0, 0.05);
  };
});

/* a palavra é a carga da barra */
scene('levanta', K(12) - 0.02, K(13) + 0.3, (root) => {
  const n = neon({ chao: 1500, molhado: 0.5 }), HIT = K(12, 1.57), bg = parede(), lav = h('<div class="fill"></div>'); root.append(bg, lav, n.el); rapido(HIT - 0.16, HIT + 0.1); const COR = [C.blue, C.purple, C.red, C.green, C.orange, C.blue], L = [...'FÍSICO'], LX = [150, 290, 425, 570, 737, 925];
  return (t, T) => {
    const sobe = ph(T, HIT - 0.16, HIT) ** 1.6, prep = ph(T, K(12), HIT - 0.16), fase = clamp(0.42 * Math.sin(prep * Math.PI * 2.5) ** 2 * (1 - sobe) + sobe), q = pulso(T, HIT, 5), sai = ph(T, K(13) - 0.02, K(13) + 0.28); n.limpa(); const tr = T < HIT ? Math.sin(T * 90) * 3 * prep : Math.sin(T * 70) * 16 * q;
    const f = boneco(n, 'press', 'shoulders', fase, { x: 540 - 8 + tr * 0.4, y: 1500, s: 4.6, cor: C.green, corpo: '#ffffff', lw: 17, luz: 1 - sai }); const by = 1500 - (150 - f.load[1]) * 4.6 - 30;
    n.tubo(`M40 ${by}H1040`, { cor: '#ffffff', lw: 14, vidro: 0, luz: 1 - sai, brilho: 0.8 }); n.texto('fica tudo', 540, 350, 130, { cor: '#cfd9e6', lw: 6, luz: falha(T, K(12), 0.9) * (1 - sai), vidro: 0, peso: 600 });
    L.forEach((c, i) => n.texto(c, LX[i] + tr, by - 26, 290, { cor: COR[i], lw: 13, luz: (T < HIT ? 0.1 : falha(T, HIT + i * 0.012, 1)) * (1 - sai), vidro: 1 - sai, cheio: 0.14, sy: 1 + 0.1 * q }));
    lav.style.background = `radial-gradient(90% 40% at 50% 40%,rgba(255,255,255,${0.2 * q}),transparent 75%)`; n.fecha({ T, longe: 1 + 1.6 * q }); root.style.opacity = ph(t, 0, 0.05) * (1 - ph(T, K(13) + 0.1, K(13) + 0.3));
  };
});
