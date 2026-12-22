// O boneco do app em tubo de neon. Uso: boneco(n, 'squat', 'quads', fase, { cor, carga: 'bar' }), com n = neon().
import { MOVES, SEGMENT, figureFrame } from './gen/figure.js';
/** Boneco do app em neon. fase de 0 a 1; (x, y) é o chão entre os pés; s é a escala. O músculo do exercício acende na cor. */
export function boneco(n, mov, musc, fase, { x = 540, y = 1330, s = 5.4, cor = '#3ecb74', corpo = '#cfd9e6', lw = 13, luz = 1, carga = 'none', eco = 0, nucleo, m: extra } = {}) {
  const seg = SEGMENT[musc], f = figureFrame(MOVES[mov], fase, seg), m = extra ?? [s, 0, 0, s, x - 100 * s, y - 150 * s], o = { m, luz, vidro: 0, brilho: eco ? 0.5 : 0.55, nucleo: nucleo ?? (eco ? 0 : 0.85) }, k = eco ? cor : corpo;
  if (f.leg2) n.tubo(f.leg2, { ...o, cor: k, lw: lw * 0.8, luz: luz * 0.62 }); for (const p of ['leg', 'torso', 'upper', 'fore']) n.tubo(f[p], { ...o, cor: k, lw }); const [hx, hy] = f.head; n.tubo(`M${hx - 10} ${hy}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0`, { ...o, cor: k, lw });
  if (!eco) { n.tubo(f.lit, { ...o, cor, lw: lw * 1.7, brilho: 1.5, nucleo: 0.7 }); if (MOVES[mov].prop) n.tubo(MOVES[mov].prop, { ...o, cor: '#5d6773', lw: lw * 0.6, luz: luz * 0.8, brilho: 0.15, nucleo: 0.2 }); if (f.cable) n.tubo(f.cable, { ...o, cor: '#8b97a5', lw: lw * 0.35, brilho: 0.2 });
    for (const q of MOVES[mov].front ? [f.load, f.load2] : [f.load]) { const [a, b] = q; if (carga === 'bar') { n.tubo(`M${a - 15} ${b}a15 15 0 1 0 30 0a15 15 0 1 0 -30 0`, { ...o, cor: '#ffffff', lw: lw * 0.9 }); n.tubo(`M${a - 3} ${b}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`, { ...o, cor: '#ffffff', lw: lw * 0.8 }); } else if (carga === 'dumbbell') n.tubo(`M${a - 7} ${b}h14M${a - 9} ${b - 6}v12M${a + 9} ${b - 6}v12`, { ...o, cor: '#ffffff', lw: lw * 0.8 }); else if (carga === 'ball') n.tubo(`M${a - 11} ${b}a11 11 0 1 0 22 0a11 11 0 1 0 -22 0`, { ...o, cor: '#ffffff', lw: lw * 0.9 }); } }
  return f;
}
