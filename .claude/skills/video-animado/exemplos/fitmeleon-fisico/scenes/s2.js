// 8,2 a 9,8 s · quatro modalidades, uma por batida · 9,8 a 13,1 s · o sol vira celular e o treino acende o corpo
import { C, W, H, BATIDA as B, SOM, scene, h, ic, phone, bodyMap, nav, chars, rep, ph, eo, eio, back, clamp, lerp, mix, rapido, tons } from '../lib.js';
import { BODY } from '../gen/muscles.js';
import { K, neon, sol, grade, falha, pulso, parede } from '../neon.js';
import { boneco } from '../boneco.js';
const M = [['Corrida', 'run', 'quads', C.blue, 'none'], ['Academia', 'squat', 'quads', C.purple, 'bar'], ['Crossfit', 'boxJump', 'glutes', C.red, 'none'], ['Casa', 'jack', 'calves', C.green, 'none']];
const CH = 1330;
scene('modalidades', K(5), K(6) + 0.24, (root) => {
  const n = neon({ chao: 0 }), s = sol(760), bg = parede(), lav = h('<div class="fill"></div>'); s.el.style.cssText += 'left:160px;top:430px;'; root.append(bg, lav, s.el, n.el);
  const fl = h('<div class="fill" style="background:#fff;opacity:0"></div>'); root.append(fl); rapido(K(5), K(6));
  return (t, T) => {
    const i = Math.min(3, Math.floor(t / B)), u = t - i * B, [nome, mov, mu, cor, carga] = M[i], tt = tons(cor), e = back(ph(u, 0, 0.15), 2), sai = ph(t, 4 * B - 0.05, 4 * B + 0.2);
    lav.style.background = `radial-gradient(90% 50% at 50% 42%,${cor}55,transparent 75%)`; s.desenha(T, tt[3], tt[0]); s.el.style.transform = `scale(${lerp(0.86, 1, e) + 0.03 * SOM.bumbo(T)})`; s.el.style.filter = `drop-shadow(0 0 60px ${cor}aa)`; s.el.style.opacity = 0.9;
    n.limpa(); grade(n, T, cor, CH, 0.75, 1); const f = (q) => mov === 'run' ? rep(q, B) : mov === 'jack' ? rep(q + 0.02, B * 1.02) : Math.sin(clamp(q / (B * 0.95)) * Math.PI) ** 0.9;
    for (const k of [3, 2, 1]) if (u - k * 0.045 > 0) boneco(n, mov, mu, f(u - k * 0.045), { x: 540 - (mov === 'run' ? k * 62 : 0), y: CH, s: 5.5, cor: M[(i + k) % 4][3], luz: 0.55 - k * 0.12, eco: 1, lw: 12, carga: 'none' });
    n.x.save(); boneco(n, mov, mu, f(u), { x: 540, y: CH, s: 5.5 * lerp(1.14, 1, eo(ph(u, 0, 0.16))), cor, corpo: '#ffffff', lw: 17, carga }); n.x.restore();
    n.texto(nome, 540, 1640, 190, { cor, lw: 9, luz: Math.min(1, u / 0.03), vidro: 0, sy: lerp(1.5, 1, e), cheio: 0.12 });
    n.fecha({ T, longe: 1 + pulso(u, 0, 8), perto: 1 }); fl.style.opacity = 0.5 * pulso(t, 0, 14) + 0.16 * pulso(u, 0, 18); root.style.opacity = 1 - sai;
  };
});

const PX = 540, PY = 1300, PS = 1.62;
const PINTA = [['quads', C.blue, 'Corrida', 'Quadríceps'], ['chest', C.purple, 'Academia', 'Peito'], ['shoulders', C.red, 'Crossfit', 'Ombros'], ['abs', C.green, 'Casa', 'Abdômen'], ['biceps', C.purple, 'Academia', 'Bíceps'], ['calves', C.blue, 'Corrida', 'Panturrilhas'], ['forearms', C.red, 'Crossfit', 'Antebraços'], ['adductors', C.green, 'Casa', 'Adutores']];
scene('corpo', K(6) - 0.02, K(8) + 0.02, (root, tl) => {
  const T0 = K(6) - 0.02, n = neon(); const bg = parede(), lav = h('<div class="fill"></div>'); root.append(bg, lav);
  const A = bodyMap('front', 372), D = bodyMap('back', 372);
  const p = phone(`<div class="abs t" style="left:18px;top:62px;font-size:31px">Treinos</div><div class="abs" style="left:18px;top:98px;font:500 15px Inter;color:${C.sub}">Cada treino pinta o seu corpo.</div><div class="abs cp" style="left:12px;top:134px;width:366px;height:372px;display:flex;justify-content:center;gap:26px"></div>
    <div class="card" style="left:16px;top:522px;width:358px;height:74px"><div class="abs mn" style="left:18px;top:14px;font:600 19px SG"></div><div class="abs mm" style="left:18px;top:42px;font:500 14px Inter;color:${C.sub}"></div><div class="abs" style="right:16px;top:23px">${ic('chevron-right', 28, C.sub)}</div></div>
    <div class="abs" style="left:18px;top:618px;font:600 19px SG">Registrar treino</div><div class="abs" style="left:16px;top:654px;width:214px;height:150px;border-radius:22px;background:${C.purple}"><div class="abs" style="left:16px;top:16px">${ic('dumbbell', 46, '#0b0c0d44')}</div><div class="abs" style="left:16px;bottom:14px;font:700 19px SG;color:#0b0c0d">Academia</div></div><div class="abs" style="left:242px;top:654px;width:214px;height:150px;border-radius:22px;background:${C.red}"></div>`, 1);
  p.querySelector('.cp').append(A.el, D.el); gsap.set(p, { x: PX - 207, y: PY - 434, scale: PS }); root.append(p); const luzTela = h('<div class="abs" style="left:12px;top:12px;width:390px;height:844px;border-radius:54px;background:#fff;z-index:20"></div>'); p.append(luzTela); root.append(n.el);
  const mn = p.querySelector('.mn'), mm = p.querySelector('.mm'); const tit = h(`<div class="abs t" style="left:0;top:0;width:1080px;text-align:center;font-size:132px;line-height:1">${chars('Todo treino\nacende você.')}</div>`); root.append(tit); tl.from(tit.querySelectorAll('.ch'), { y: 60, opacity: 0, duration: 0.3, stagger: 0.012, ease: 'back.out(2)' }, 0.16);
  rapido(T0, T0 + 0.3); rapido(K(7) - 0.12, K(7) + 0.16); const ROD = 'M66 0H348A66 66 0 0 1 414 66V802A66 66 0 0 1 348 868H66A66 66 0 0 1 0 802V66A66 66 0 0 1 66 0Z';
  return (t, T) => {
    const nasce = eo(ph(t, 0, 0.2)), i = Math.min(7, Math.floor((T - K(6)) / B + 1e-6)), u = T - K(6, Math.max(0, i)), [m, cor, mod, nm] = PINTA[Math.max(0, i)], z = eio(ph(T, K(7) - 0.12, K(7) + 0.16));
    PINTA.forEach(([a, c], j) => { const q = K(6, j) , l = T >= q ? 1 : 0; A.paint(a, mix('#ffffff', c, ph(T, q, q + 0.2)), l); D.paint(a, c, l); }); for (const [a, c, q] of [['hamstrings', C.blue, 0], ['back', C.purple, 1], ['glutes', C.green, 3], ['traps', C.red, 2], ['triceps', C.purple, 4]]) D.paint(a, c, T >= K(6, q) ? 1 : 0); mn.textContent = nm; mm.textContent = `${mod} · Hoje`;
    luzTela.style.opacity = 1 - ph(t, 0.1, 0.32); const cz = lerp(PS, 5.2, z); gsap.set(p, { scale: cz * lerp(0.5, 1, back(nasce, 1.2)), y: lerp(PY - 434, 1010 - 434 + 110 * 5.2, z) }); p.style.opacity = 1 - ph(T, K(7), K(7) + 0.14);
    lav.style.background = `radial-gradient(80% 46% at 50% 58%,${cor}${Math.round(60 + 70 * pulso(u, 0, 5)).toString(16)},transparent 75%)`;
    tit.style.transform = `translateY(${262 - z * 30}px)`; n.limpa(); const k = cz * lerp(0.5, 1, back(nasce, 1.2)); if (T < K(7) + 0.1) n.tubo(ROD, { cor, lw: 9, vidro: 0, luz: (0.75 + 0.5 * pulso(u, 0, 6)) * (1 - z), m: [k, 0, 0, k, PX - 207 * k, lerp(PY, 1010 + 110 * 5.2, z) - 434 * k] });
    if (z > 0.3) { const q = ph(z, 0.3, 1), s = lerp(2.1, 3.3, eo(ph(T, K(7) - 0.06, K(8)))) * lerp(0.8, 1, q), S = [s, 0, 0, s, 540 - 100 * s, 1215 - 200 * s], E = [-s, 0, 0, s, 540 + 100 * s, 1215 - 200 * s]; const par = (d, o) => { n.tubo(d, { ...o, m: S }); n.tubo(d, { ...o, m: E }); };
      n.tubo('M85 28a15 19 0 1 0 30 0a15 19 0 1 0 -30 0Z', { cor: '#cfd9e6', lw: 7, luz: q, m: S }); for (const [a, d] of Object.entries(BODY.front)) if (d) { const j = PINTA.findIndex((v) => v[0] === a), on = j < 0 ? 0 : T >= K(6, j) || j < 4; const em = K(6, j), nova = j >= 4 && on ? pulso(T, em, 6) : 0; par(d, on ? { cor: PINTA[j][1], lw: 7 + 7 * nova, luz: q, brilho: 1.2 + nova * 2 } : { cor: '#8b97a5', lw: 5, luz: 0.28 * q, brilho: 0.4 }); } }
    n.fecha({ T, longe: 1 + 0.8 * pulso(u, 0, 7) }); root.style.opacity = ph(t, 0, 0.06);
  };
});
