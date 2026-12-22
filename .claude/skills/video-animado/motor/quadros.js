// Junta várias fotos do mesmo quadro em uma só, como o obturador de uma câmera: é o desfoque de movimento.
// A soma é feita em luz linear (o branco deixa rastro claro, como em filme) e o grão evita faixas nos degradês.
const zlib = require('zlib');
/** PNG de 8 bits (RGB ou RGBA, sem entrelaçar), como o Chromium grava. */
function png(b) {
  let p = 8, w, h, c; const d = [];
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8); if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); c = b[p + 17] === 6 ? 4 : 3; } else if (t === 'IDAT') d.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const z = zlib.inflateSync(d.length > 1 ? Buffer.concat(d) : d[0]), l = w * c, o = new Uint8Array(l * h);
  for (let y = 0; y < h; y++) {
    const f = z[y * (l + 1)], i = y * (l + 1) + 1, q = y * l;
    if (f === 0) o.set(z.subarray(i, i + l), q);
    else if (f === 1) { for (let x = 0; x < c; x++) o[q + x] = z[i + x]; for (let x = c; x < l; x++) o[q + x] = z[i + x] + o[q + x - c]; }
    else if (f === 2) for (let x = 0; x < l; x++) o[q + x] = z[i + x] + (y ? o[q + x - l] : 0);
    else for (let x = 0; x < l; x++) { const a = x >= c ? o[q + x - c] : 0, u = y ? o[q + x - l] : 0, e = x >= c && y ? o[q + x - l - c] : 0; if (f === 3) o[q + x] = z[i + x] + ((a + u) >> 1); else { const pa = Math.abs(u - e), pb = Math.abs(a - e), pc = Math.abs(a + u - 2 * e); o[q + x] = z[i + x] + (pa <= pb && pa <= pc ? a : pb <= pc ? u : e); } }
  }
  return { w, h, c, px: o };
}
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 4095; });
const VOLTA = new Float32Array(4097).map((_, i) => { const v = i / 4095; return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
class Obturador {
  constructor(grao = 0) { this.grao = grao; this.n = 0; this.r = new Float32Array(65536); let s = 12345; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const a = s / 0x7fffffff; s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; this.r[i] = a + s / 0x7fffffff - 1; } }
  soma(buf) { const { w, h, c, px } = png(buf), t = w * h; if (!this.a || this.a.length !== t * 3) { this.a = new Float32Array(t * 3); this.o = Buffer.alloc(t * 3); } const a = this.a, z = this.n === 0; if (this.n === 0) this.um = c === 3 ? px : null; for (let i = 0, j = 0; j < t * 3; i += c, j += 3) { if (z) { a[j] = LIN[px[i]]; a[j + 1] = LIN[px[i + 1]]; a[j + 2] = LIN[px[i + 2]]; } else { a[j] += LIN[px[i]]; a[j + 1] += LIN[px[i + 1]]; a[j + 2] += LIN[px[i + 2]]; } } this.n++; }
  /** Quadro pronto em RGB. `q` é o número do quadro: o grão muda a cada um e sai igual em toda execução. */
  fecha(q) {
    const { a, o, r, grao } = this, k = 1 / this.n; let s = (q * 7919) & 65535;
    for (let j = 0; j < o.length; j += 3) { const g = r[s = (s + 1) & 65535] * grao; if (!(j % 3240)) s = (s + 1657 + ((q * 31 + j) & 1023)) & 65535; const m = g * 0.5; let v = VOLTA[(a[j] * k + 0.5) | 0] + g + 0.5; o[j] = v < 0 ? 0 : v > 255 ? 255 : v; v = VOLTA[(a[j + 1] * k + 0.5) | 0] + g + 0.5; o[j + 1] = v < 0 ? 0 : v > 255 ? 255 : v; v = VOLTA[(a[j + 2] * k + 0.5) | 0] + g + 0.5; o[j + 2] = v < 0 ? 0 : v > 255 ? 255 : v; }
    this.n = 0; return o;
  }
}
module.exports = { png, Obturador };
