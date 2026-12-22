// 0 a 4,1 s · o dia dentro da tela: um dedo por batida · 4,1 a 8,2 s · a tela apaga, o coração bate e a placa acende na voz
import { C, W, H, BATIDA as B, SOM, scene, h, ic, ph, eo, eio, clamp, lerp, rng, rapido } from '../lib.js';
import { K, neon, falha, pulso } from '../neon.js';
const CZ = ['#8b929a', '#6f767e', '#a3a9b0'];
scene('digital', 0, K(3), (root, tl) => {
  root.style.background = '#000'; const R = rng(4), P = 1500;
  const PALAVRAS = ['', 'O dia', 'inteiro', 'no', 'digital.', 'Só mais um.', 'Só mais um.', 'Só mais um.', 'Só mais um.', ''];
  const tela = h(`<div class="fill" style="background:#15171a;overflow:hidden"></div>`), tira = h('<div class="abs" style="left:0;top:0;width:1080px"></div>'); root.append(tela); tela.append(tira);
  PALAVRAS.forEach((w, i) => { const g = `linear-gradient(${R() * 360}deg,#3a3f45,#23262a 60%,#50565d)`; tira.append(h(`<div class="abs" style="left:0;top:${i * P}px;width:1080px;height:${P - 40}px">
    <div class="abs" style="left:48px;top:60px;width:112px;height:112px;border-radius:50%;background:#50565d"></div><div class="abs" style="left:190px;top:78px;width:${240 + R() * 200}px;height:30px;border-radius:15px;background:#50565d"></div><div class="abs" style="left:190px;top:126px;width:${120 + R() * 120}px;height:24px;border-radius:12px;background:#363b40"></div>
    <div class="abs" style="left:0;top:220px;width:1080px;height:1030px;background:${g};display:flex;align-items:center;justify-content:center"><div class="t" style="font-size:${i > 4 ? 168 : 268}px;color:#dfe3e7;white-space:nowrap">${w || ic('play', 260, '#8b929a')}</div></div>
    <div class="abs" style="left:48px;top:1290px;display:flex;gap:44px">${ic('heart-outline', 84, CZ[0])}${ic('comment-outline', 80, CZ[0])}${ic('share-variant', 78, CZ[0])}</div></div>`)); });
  const pil = h(`<div class="abs" style="left:290px;top:270px;width:500px;height:104px;border-radius:52px;background:#0a0b0c;border:2px solid #42474d;display:flex;align-items:center;justify-content:center;gap:18px;font:600 46px SG;color:#dfe3e7">${ic('cellphone', 50, '#a4a9ae')}<span class="tt num"></span></div>`); tela.append(pil);
  const dedo = h('<div class="abs" style="left:0;top:0;width:190px;height:190px;margin:-95px;border-radius:50%;background:rgba(255,255,255,.2);border:5px solid rgba(255,255,255,.6)"></div>'); tela.append(dedo);
  const fio = h('<div class="fill" style="background:#e9f2ff;opacity:0"></div>'); tela.append(fio); const tt = pil.querySelector('.tt'); const OFF = K(2, 2); rapido(0, 3.7); rapido(OFF, OFF + 0.4);
  return (t) => {
    let y = 0; for (let b = 0; b < 8; b++) y += 1 - (1 - ph(t, b * B, b * B + 0.27)) ** 4; y += 0.62 * eo(ph(t, K(2), K(2) + 0.62)) ; tira.style.transform = `translateY(${330 - y * P}px)`;
    const b = Math.floor(t / B), u = t - b * B, q = eo(ph(u, 0, 0.17)), some = t < K(2) ? 1 - ph(u, 0.17, 0.24) + ph(u, 0.32, 0.4) : 1 - ph(t, K(2) + 0.45, K(2) + 0.6); dedo.style.transform = `translate(${800 - q * 40}px,${lerp(1500, 1010, u > 0.24 ? 0 : q)}px) scale(${1 - 0.12 * clamp(some)})`; dedo.style.opacity = clamp(some);
    const min = Math.round(lerp(96, 432, ph(t, 0, K(2, 1)))); tt.textContent = `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} de tela`;
    const k = ph(t, OFF, OFF + 0.13), j = ph(t, OFF + 0.13, OFF + 0.3); tela.style.transform = `scale(${1 - 0.995 * j ** 2},${Math.max(0.0035, 1 - k ** 0.6)})`; tela.style.borderRadius = `${k * 40}px`; fio.style.opacity = k ** 2; tela.style.visibility = t > OFF + 0.3 ? 'hidden' : 'visible'; tela.style.filter = t > K(2) && t < OFF ? `brightness(${1 - 0.3 * ph(t, K(2), OFF)})` : 'none';
  };
});

const CHAO = 1470;
scene('placa', K(2, 2) + 0.12, K(5) + 0.02, (root) => {
  const T0 = K(2, 2) + 0.12, n = neon({ chao: CHAO }); root.style.background = 'transparent';
  const bg = h('<div class="fill" style="background:radial-gradient(90% 46% at 50% 48%,#15171c,#060708 72%);opacity:0"></div>'); root.append(bg, n.el);
  const F = [K(4, 1.6), K(3), K(3, 1.5), K(3, 3), K(4, 0.5)]; rapido(K(4, 3), K(5)); rapido(F[0], F[0] + 0.12);
  return (_, T) => {
    bg.style.opacity = ph(T, K(3) - 0.1, K(3)); n.limpa(); const bt = K(2, 2.5), z = ph(T, K(4, 2.9), K(5)) ** 3, zoom = lerp(1 + 0.05 * ph(T, F[0], K(5)), 15, z);
    // batimento: o fio de luz da tela vira pulso
    const p = eio(ph(T, bt, bt + 0.36)), sai = ph(T, bt + 0.24, bt + 0.6); const d = 'M0 960H330L372 930L410 990L470 700L548 1190L604 900L640 975L676 960H1080'; if (T > bt && sai < 1) n.tubo(d, { cor: '#e9f2ff', lw: 10, vidro: 0, L: 1800, p, de: Math.min(p, eio(sai)), luz: 1 });
    // a placa: cada palavra acende com a voz. "Chega de tela" queima quando chega o "físico"
    if (T > K(3) - 0.05) { const vd = ph(T, K(3) - 0.05, K(3) + 0.1), queima = T > K(4, 0.5) ? Math.max(0, 0.35 - (T - K(4, 0.5)) * 1.2) * (Math.sin(T * 130) > 0 ? 1 : 0.2) : 1, ff = falha(T, F[0], 1);
      n.texto('chega de', 540, 560, 150, { cor: '#cfd9e6', lw: 6, luz: falha(T, F[1], 0.9) * queima, vidro: vd, peso: 600 }); n.texto('TELA', 540, 800, 260, { cor: '#cfd9e6', lw: 9, luz: falha(T, F[2], 0.95) * queima, vidro: vd });
      n.texto('vem pro', 540, 1010, 150, { cor: C.green, lw: 6, luz: falha(T, F[3], 0.95) * (0.8 + 0.2 * ff), vidro: vd, peso: 600 }); n.texto('FÍSICO', 540, 1330, 300, { cor: C.green, lw: 13, luz: ff, vidro: vd, cheio: 0.1 * ff }); }
    n.fecha({ T, longe: 1 + 1.4 * pulso(T, F[0], 4), perto: 1 + 0.5 * pulso(T, F[0], 5) }); n.el.style.transformOrigin = '887px 1225px'; n.el.style.transform = `translate(${(540 - 887) * z}px,${(820 - 1225) * z}px) scale(${zoom})`; n.el.style.opacity = 1 - ph(T, K(5) - 0.05, K(5)) * 0.4;
  };
});
