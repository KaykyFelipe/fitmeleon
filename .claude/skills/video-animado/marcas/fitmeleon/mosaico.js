// Mosaico com os 62 movimentos do app, todos treinando. A câmera vai de um quadrado só até centenas, e os quadrados podem escrever uma palavra.
import { C, W, H, BATIDA as B, SOM, ph, clamp, lerp } from './lib.js';
import { MOVES, SEGMENT, figureFrame } from './gen/figure.js';
import CAT from './gen/catalogo.js';
export { CAT };
/** Cor do exercício: corrida azul, academia roxo, funcionais em vermelho, verde e laranja. */
export const corDe = (e, i) => e[1] === 'run' ? C.blue : e[4] ? C.purple : [C.red, C.green, C.red, C.orange][i % 4];
const NF = 10, SP = 64;
/** Boneco cheio (não neon), pintado num canvas já transformado para a caixa de 200 × 200. */
export function pintaBoneco(x, e, cor, f, claro) { const m = MOVES[e[1]], seg = SEGMENT[e[3]], q = figureFrame(m, f, seg), tr = (d, c, w) => { if (!d) return; x.strokeStyle = c; x.lineWidth = w; x.stroke(new Path2D(d)); }; x.lineCap = x.lineJoin = 'round'; const a = claro ? '#0b0c0d' : '#8d949d', b = claro ? '#0b0c0d' : '#5b6168';
  if (m.prop) tr(m.prop, claro ? '#0b0c0d55' : '#3a3f44', 7); tr(q.leg2, b, 11); tr(q.leg, a, 12); tr(q.torso, a, 20); x.fillStyle = a; x.beginPath(); x.arc(q.head[0], q.head[1], 11, 0, 7); x.fill(); tr(q.upper, b, 11); tr(q.fore, a, 9); tr(q.lit, claro ? '#ffffff' : cor, 15); if (e[2] !== 'none') { const [lx, ly] = q.load; x.beginPath(); x.arc(lx, ly, e[2] === 'bar' ? 13 : 8, 0, 7); if (e[2] === 'bar') { x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); } else { x.fillStyle = '#fff'; x.fill(); } } }
const quad = (x, r) => { x.beginPath(); x.roundRect(6, 6, 188, 188, r); };
function celula(x, e, cor, f, claro) { x.fillStyle = claro ? cor : '#16181b'; quad(x, 44); x.fill(); x.save(); x.translate(10, 34); x.scale(0.9, 0.9); pintaBoneco(x, e, cor, f, claro); x.restore(); }
const tira = (faz) => { const c = document.createElement('canvas'); c.width = SP * NF; c.height = SP; const x = c.getContext('2d'); for (let k = 0; k < NF; k++) { x.save(); x.translate(k * SP, 0); x.scale(SP / 200, SP / 200); faz(x, k / (NF - 1)); x.restore(); } return c; };
const SPR = {}, spr = (k, cl) => (SPR[`${k},${cl}`] ??= tira((x, f) => celula(x, CAT[k], corDe(CAT[k], k), f, cl))), SO = {}, so = (k) => (SO[k] ??= tira((x, f) => { x.translate(10, 34); x.scale(0.9, 0.9); pintaBoneco(x, CAT[k], '#ffffff', f, 1); }));
/* alfabeto de quadrados: 7 linhas por letra, dobradas na altura */
const F57 = Object.fromEntries(`A 111/1...1/1...1/11111/1...1/1...1/1...1|B1111/1...1/1...1/1111/1...1/1...1/1111|C.1111/1/1/1/1/1/.1111|D1111/1...1/1...1/1...1/1...1/1...1/1111|E11111/1/1/1111/1/1/11111|F11111/1/1/1111/1/1/1|G.1111/1/1/1..11/1...1/1...1/.1111|H1...1/1...1/1...1/11111/1...1/1...1/1...1|I111/.1/.1/.1/.1/.1/111|J..111/...1/...1/...1/...1/1..1/.11|K1...1/1..1/1.1/11/1.1/1..1/1...1|L1/1/1/1/1/1/11111|M1...1/11.11/1.1.1/1.1.1/1...1/1...1/1...1|N1...1/11..1/11..1/1.1.1/1..11/1..11/1...1|O.111/1...1/1...1/1...1/1...1/1...1/.111|P1111/1...1/1...1/1111/1/1/1|Q.111/1...1/1...1/1...1/1.1.1/1..1/.11.1|R1111/1...1/1...1/1111/1.1/1..1/1...1|S.1111/1/1/.111/....1/....1/1111|T11111/..1/..1/..1/..1/..1/..1|U1...1/1...1/1...1/1...1/1...1/1...1/.111|V1...1/1...1/1...1/1...1/1...1/.1.1/..1|W1...1/1...1/1...1/1.1.1/1.1.1/11.11/1...1|X1...1/1...1/.1.1/..1/.1.1/1...1/1...1|Y1...1/1...1/.1.1/..1/..1/..1/..1|Z11111/....1/...1/..1/.1/1/11111`.split('|').map((s) => [s[0], s.slice(1).replace(/^ /, '.').split('/')]));
const ACENTO = { '\u0301': [[1, -10], [0, -9]], '\u0300': [[-1, -10], [0, -9]], '\u0302': [[-1, -9], [0, -10], [1, -9]], '\u0303': [[-2, -9], [-1, -10], [0, -9], [1, -10]], '\u0327': [[0, 7], [-1, 8]] };
/** Palavra em maiúsculas (com acento) como mapa "coluna,linha" → [cor, índice da letra]. Até 6 letras lê bem em 1080 de largura. */
export function emQuadrados(palavra, cores) {
  const L = [...palavra.toUpperCase()].map((c) => { const [b, ...a] = [...c.normalize('NFD')]; if (!F57[b]) throw new Error(`mosaico: não tenho o desenho da letra "${c}"`); return { d: F57[b], a, w: b === 'I' ? 3 : 5 }; }), tot = L.reduce((s, l) => s + l.w + 1, -1), mapa = new Map(); let u = -Math.floor(tot / 2);
  L.forEach((l, i) => { const v = [cores[i % cores.length], i]; l.d.forEach((r, y) => [...r].forEach((q, x) => { if (q === '1') for (const d of [0, 1]) mapa.set(`${u + x},${-7 + y * 2 + d}`, v); })); for (const a of l.a) for (const [x, y] of ACENTO[a] ?? []) mapa.set(`${u + (l.w >> 1) + x},${y}`, v); u += l.w + 1; }); return { mapa, colunas: tot };
}
/** centro: número do exercício no meio do quadro; corCentro acende esse quadrado enquanto `meio` for verdadeiro.
 *  desenha(T, { z: lado do quadrado em px, giro, sobe, apaga: 0 a 1, onda: (distância) => 0 a 1, meio, aceso: segundos desde que a palavra acendeu, ou < 0 }) */
export function mosaico({ palavra = '', cores = [C.blue, C.purple, C.red, C.green, C.orange], centro = 54, corCentro } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), br = document.createElement('canvas'), bx = br.getContext('2d'); c.width = W; c.height = H; c.className = 'abs'; br.width = W / 6; br.height = H / 6; const P = palavra ? emQuadrados(palavra, cores) : { mapa: new Map(), colunas: 0 }; CAT.forEach((_, k) => { spr(k, 0); spr(k, 1); });
  return { el: c, colunas: P.colunas, desenha(T, { z = 150, giro = 0, sobe = 0, apaga = 0, onda = () => 0, meio = false, aceso = -1 } = {}) {
    const R = Math.hypot(W, H) / 2 / z + 1, nx = Math.ceil(giro ? R : W / 2 / z + 1), ny = Math.ceil(giro ? R : H / 2 / z + 1), pal = aceso >= 0; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#08090a'; x.fillRect(0, 0, W, H); bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, br.width, br.height); x.translate(W / 2, H / 2 - sobe); x.rotate(giro);
    for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
      const sx = i * z, sy = j * z; if (!giro && (Math.abs(sx) > W / 2 + z || Math.abs(sy) > H / 2 + z + 40)) continue; const k = ((i + j * 9 + centro) % 62 + 62 * 9) % 62, e = CAT[k], no = !i && !j && corCentro, cor = no ? corCentro : corDe(e, k), d = Math.hypot(i, j * 0.8), fase = (T / B - d * 0.07 + 40) % 1, f = Math.sin(clamp(fase / 0.92) * Math.PI), L = P.mapa.get(`${i},${j}`), on = pal && L && aceso >= L[1] * 0.012, o = onda(d) > 0.5;
      if (z > 90) { x.save(); x.translate(sx - z / 2, sy - z / 2); x.scale(z / 200, z / 200); celula(x, e, cor, f, o || (no && meio)); x.restore(); continue; }
      x.globalAlpha = on ? 1 : 1 - apaga; const q = Math.round(f * (NF - 1)) * SP;
      if (on) { x.fillStyle = L[0]; x.fillRect(sx - z * 0.47, sy - z * 0.47, z * 0.94, z * 0.94); x.globalCompositeOperation = 'source-atop'; x.drawImage(so(k), q, 0, SP, SP, sx - z / 2, sy - z / 2, z, z); x.globalCompositeOperation = 'source-over'; bx.fillStyle = L[0]; bx.fillRect((W / 2 + sx - z / 2) / 6, (H / 2 - 30 + sy - z / 2) / 6, z / 6, z / 6); } else x.drawImage(spr(k, o ? 1 : 0), q, 0, SP, SP, sx - z / 2, sy - z / 2, z, z);
      x.globalAlpha = 1;
    }
    if (pal) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'lighter'; x.filter = 'blur(26px)'; x.globalAlpha = 0.5 + 0.5 * Math.exp(-aceso * 5); x.drawImage(br, 0, 0, W, H); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  } };
}
