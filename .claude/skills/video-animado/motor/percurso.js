// Percurso em 3D desenhado com neon: a câmera segue quem corre e depois sobe até a vista de cima.
import { W, H, clamp, lerp } from './base.js';
/** Curva suave por pontos [x, z] (fechada). lista: pontos da curva; em(u): posição de 0 a 1; plano(): o mesmo traço em SVG, para um mapa pequeno. */
export function percurso(pontos, N = 320) {
  const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3), n = pontos.length, lista = [];
  for (let i = 0; i <= N; i++) { const q = (i / N) * n, k = Math.floor(q) % n, u = q - Math.floor(q), g = (j) => pontos[(k + j + n) % n]; lista.push([cr(g(-1)[0], g(0)[0], g(1)[0], g(2)[0], u), cr(g(-1)[1], g(0)[1], g(1)[1], g(2)[1], u)]); }
  const em = (u) => { const q = clamp(u) * N, i = Math.min(N - 1, q | 0), f = q - i; return [lerp(lista[i][0], lista[i + 1][0], f), lerp(lista[i][1], lista[i + 1][1], f)]; };
  return { lista, em, N, plano: ({ x = 0, y = 0, escala = 28, cada = 4 } = {}) => lista.filter((_, i) => i % cada === 0).map(([a, b], i) => `${i ? 'L' : 'M'}${(x + a * escala).toFixed(1)} ${(y - b * escala).toFixed(1)}`).join('') };
}
/** Câmera sobre o chão. n: neon(). alvo: ponto do chão no centro; giro em radianos; inc: 0.6 quase na altura dos olhos, 1.42 vista de cima; dist: distância. */
export function chao3d(n, { alvo = [0, 0], giro = 0, inc = 0.62, dist = 4.2, foco = 1500, x: X0 = W / 2, y: Y0 = H * 0.55 } = {}) {
  /** Ponto do mundo na tela: [x, y, escala], ou null se ficou atrás da câmera. */
  const ponto = (x, z, y = 0) => { const dx = x - alvo[0], dz = z - alvo[1], rx = dx * Math.cos(giro) - dz * Math.sin(giro), rz = dx * Math.sin(giro) + dz * Math.cos(giro), yy = rz * Math.sin(inc) + y * Math.cos(inc), zz = dist + rz * Math.cos(inc) - y * Math.sin(inc); return zz < 0.35 ? null : [X0 + rx * foco / zz, Y0 - yy * foco / zz, foco / zz]; };
  const traco = (ps, o) => { let d = '', pen = 0; for (const q of ps) { if (!q) { pen = 0; continue; } d += `${pen ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`; pen = 1; } if (d) n.tubo(d, o); };
  return { ponto,
    /** Reta no chão, de A a D. */
    reta: (A, D, o, k = 14) => traco(Array.from({ length: k + 1 }, (_, i) => ponto(lerp(A[0], D[0], i / k), lerp(A[1], D[1], i / k))), o),
    /** Trecho do percurso, de 0 a 1. */
    caminho: (p, de, ate, o) => { const ps = []; for (let i = Math.floor(de * p.N); i <= Math.floor(ate * p.N); i++) ps.push(ponto(...p.lista[i])); const w = ponto(...p.em(ate)); if (w && ate < 1) ps.push(w); traco(ps, o); } };
}
