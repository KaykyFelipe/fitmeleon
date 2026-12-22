// 14,8 a 20 s · a linha é o chão. FIT acende, MELEON sobe e empurra, o camaleão cai em cima e cada letra ganha a própria luz
import { C, W, H, BATIDA as B, COMPASSO as K, SOM, scene, h, letreiro, brasas, chars, TRACOS, ph, eo, eio, back, blink, lerp, clamp, mix, rapido } from '../lib.js';
const T0 = 8 * K, CHAO = 1130, FONTE = "700 100px SG", CORES = [C.green, C.blue, C.purple, C.red, C.orange];
const m = document.createElement('canvas').getContext('2d'); m.font = FONTE;
const larg = (s, t) => [...s].reduce((a, c) => a + m.measureText(c).width * t / 100 - t * 0.035, 0) + t * 0.035;
const TAM = 100 * 960 / larg('MELEON', 100), ALT = TAM * 0.7, X0 = (W - 960) / 2, LINHA1 = ALT + 44;   // ALT: altura da maiúscula
const folhas = TRACOS.folhas.map((d) => new Path2D(d)), cauda = new Path2D(TRACOS.cauda), boca = new Path2D(TRACOS.boca);
scene('estreia', T0, 20.1, (root, tl) => {
  root.style.background = '#050506'; const FIT = 0, MEL = 2 * B, CAI = K, sFit = larg('FIT', TAM), camX = X0 + sFit + 56, camW = 960 - sFit - 56, camH = camW * 330 / 390;
  const cor = (i, t) => { if (t < CAI) return C.green; const p = Math.floor((t - CAI) / B), q = eo(ph(t - CAI - p * B, 0, 0.12)); if (p >= 4) return mix(CORES[(i + 3) % 5], CORES[(i + 4) % 5], eio(ph(t, 2 * K, 2 * K + 0.5))); return mix(p ? CORES[(i + p - 1) % 5] : C.green, CORES[(i + p) % 5], q); };
  const bicho = (t) => { const p = Math.min(4, Math.floor((t - CAI) / B)), s_ = [C.green, C.orange, C.purple, C.blue, C.green]; return p ? mix(s_[p - 1], s_[p], eo(ph(t - CAI - p * B, 0, 0.14))) : C.green; };
  const palavra = (x, s, X, Y, t, i0) => { x.font = `700 ${TAM}px SG`; let u = X; [...s].forEach((c, i) => { x.fillStyle = cor(i0 + i, t); x.fillText(c, u, Y); u += m.measureText(c).width * TAM / 100 - TAM * 0.035; }); };
  const pinta = (x, t) => {
    x.textBaseline = 'alphabetic'; const e = eo(ph(t, MEL, MEL + 0.13)), sob = t < MEL ? 0 : LINHA1 * (e + 0.05 * Math.sin(ph(t, MEL + 0.1, MEL + 0.34) * Math.PI));
    x.save(); x.beginPath(); x.rect(0, 0, W, CHAO); x.clip(); const ent = back(ph(t, 0, 0.16), 1.6); const g = lerp(2.15, 1, e); x.save(); x.translate(lerp((W - sFit * g) / 2, X0, e), CHAO - sob); x.scale(g, g * Math.max(0.02, ent)); palavra(x, 'FIT', 0, 0, t, 0); x.restore();
    if (t >= MEL) palavra(x, 'MELEON', X0, CHAO + (1 - e) * ALT, t, 3);
    if (t >= CAI - 0.17) { const p = ph(t, CAI - 0.17, CAI) ** 1.7, b = Math.exp(-(t - CAI) * 11) * (t >= CAI), y = lerp(-camH - 200, CHAO - LINHA1 - camH + 14, p), k = camW / 390; x.translate(camX + camW / 2, y + camH); x.scale(k * (1 + b * 0.12), k * (1 - b * 0.2)); x.translate(-512, -615); x.fillStyle = t < CAI ? C.green : bicho(t); folhas.forEach((f) => x.fill(f)); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 18; x.lineCap = 'round'; x.stroke(cauda); x.stroke(boca); const o = Math.max(0.04, blink(t, [CAI + 2.5 * B, 2 * K + 0.55]) * (t < CAI + 0.1 ? 0.3 : 1)), olha = t < CAI + 2 * B ? -1 : t < 2 * K + 0.3 ? 0.3 : 0; x.beginPath(); x.ellipse(620, 415, 51, 51 * o, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.beginPath(); x.ellipse(620 + olha * 20, 415 + (t < CAI + 2 * B ? 14 : 0), 24, 24 * Math.min(1, o * 1.3), 0, 0, 7); x.fill(); }
    x.restore();
  };
  const l = letreiro({ pinta: (x, T) => pinta(x, T - T0), chao: CHAO }); root.append(l.el); const j = brasas({ n: 150, cor: ['#ffffff', ...CORES], semente: 8, origem: [camX, CHAO - LINHA1, camW, 0], de: CAI, jorro: 1.6, sobe: 1500, abre: 1300, tam: [2, 6], vida: [0.7, 2.2] }), p = brasas({ n: 46, cor: ['#ffffff', ...CORES], semente: 5, origem: [0, CHAO, W, 60], sobe: 130, abre: 24, tam: [1.5, 3.6], vida: [2, 4] }); root.append(p.el, j.el);
  const s = h(`<div class="abs t" style="left:0;width:${W}px;text-align:center;top:1440px;font-size:98px;color:#fff;text-shadow:0 2px 30px #050506">${chars('Seu treino tem cor.')}</div>`); root.append(s); tl.from(s.querySelectorAll('.ch'), { y: 46, opacity: 0, filter: 'blur(10px)', duration: 0.3, stagger: 0.02, ease: 'power3.out' }, CAI + B); rapido(T0 + CAI - 0.17, T0 + CAI + 0.05); rapido(T0 + MEL, T0 + MEL + 0.12);
  const z = h('<div class="fill" style="background:#050506;opacity:0"></div>'); root.append(z); tl.to(z, { opacity: 1, duration: 0.3, ease: 'power1.in' }, 20 - T0 - 0.32);
  const pulso = (t, a, k) => (t >= a ? Math.exp(-(t - a) * k) : 0);
  return (t, T) => { const hit = Math.max(pulso(t, FIT, 4), pulso(t, MEL, 4), 1.15 * pulso(t, CAI, 3.4), ...[1, 2, 3].map((i) => 0.55 * pulso(t, CAI + i * B, 6)), 0.8 * pulso(t, 2 * K, 3)), foco = W / 2 + Math.sin(t * 0.7 - 0.6) * 260, vale = t > MEL - 0.14 && t < MEL ? 0.35 : t > CAI - 0.16 && t < CAI ? 0.3 : 1;
    l.desenha(T, { luz: (0.62 + hit * 0.95) * vale, raio: (0.55 + hit * 0.9) * vale, foco: [foco, CHAO - ALT * (t < MEL ? 0.4 : 0.9)], alcance: 0.9, nucleo: clamp(0.22 + hit * 0.8), linha: 0.9 * Math.exp(-t * 3), agua: 1 }); p.desenha(t + 3); j.desenha(t); l.el.style.transform = `scale(${1 + 0.018 * ph(t, 0, 5.3) + 0.012 * hit})`; };
});
