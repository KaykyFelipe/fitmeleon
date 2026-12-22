// Neon: vidro apagado, gás aceso, miolo branco, luz na parede e reflexo no chão molhado. Canvas 2D: vários tubos, textos e formas no mesmo quadro.
// Importe de '../neon.js' (não vem no lib.js). A cada quadro: n.limpa(), depois tubo/texto/luz, depois n.fecha({ T }).
// Movimento dentro do canvas não entra na medição do desfoque: marque o trecho com rapido(de, ate).
import { W, H, BATIDA, clamp, mix, h, SOM } from './lib.js';
/** Instante do compasso c, batida b. */
export const K = (c, b = 0) => (c * 4 + b) * BATIDA;
const tela = (w, a) => { const c = document.createElement('canvas'); c.width = w; c.height = a; return c; };
const medidor = document.createElementNS('http://www.w3.org/2000/svg', 'path');
export const comprimento = (d) => { medidor.setAttribute('d', d); return medidor.getTotalLength(); };
export const ponto = (d, l) => { medidor.setAttribute('d', d); const p = medidor.getPointAtLength(l); return [p.x, p.y]; };
export function neon({ chao = 0, molhado = 0.42, css = '' } = {}) {
  const c = tela(W, H), x = c.getContext('2d'), a = tela(W, H), ax = a.getContext('2d'), g = tela(W / 6, H / 6), gx = g.getContext('2d'), g1 = tela(W / 6, H / 6), x1 = g1.getContext('2d'), g2 = tela(W / 12, H / 12), x2 = g2.getContext('2d'), r = tela(W / 3, H / 3), rx = r.getContext('2d');
  c.className = 'abs'; c.style.cssText = `left:0;top:0;${css}`;
  const n = {
    el: c, x: ax,
    limpa() { ax.setTransform(1, 0, 0, 1, 0, 0); ax.clearRect(0, 0, W, H); gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, g.width, g.height); },
    /** Traça um caminho. d: texto SVG ou Path2D. luz 0 apaga (fica o vidro). m: matriz [a,b,c,d,e,f]. p: quanto do traço já saiu (com L). */
    tubo(d, { cor = '#ffffff', lw = 12, luz = 1, vidro = 1, nucleo = 0.85, m, p = 1, L = 0, de = 0, brilho = 1, cap = 'round' } = {}) {
      if (p <= 0) return; let q = typeof d === 'string' ? new Path2D(d) : d; if (m) { const u = new Path2D(); u.addPath(q, new DOMMatrix(m)); q = u; const k = Math.hypot(m[0], m[1]); L *= k; }
      const tr = (k, w, s, al) => { k.lineCap = cap; k.lineJoin = 'round'; k.lineWidth = w; k.strokeStyle = s; k.globalAlpha = clamp(al); if (L) { k.setLineDash([L * (p - de), L * 2]); k.lineDashOffset = -L * de; } k.stroke(q); k.setLineDash([]); k.globalAlpha = 1; };
      if (vidro && luz < 0.9) tr(ax, lw, '#2b2f35', vidro * (1 - luz)); if (luz <= 0.01) return;
      tr(ax, lw, cor, luz); tr(ax, lw * 0.44, mix(cor, '#ffffff', 0.86), luz * nucleo); gx.setTransform(1 / 6, 0, 0, 1 / 6, 0, 0); tr(gx, Math.max(8, lw * 1.5), cor, luz * brilho);
    },
    /** Palavra em contorno de tubo. sx e sy esticam a partir da linha de base. */
    texto(s, X, Y, tam, { cor = '#ffffff', lw = 10, luz = 1, vidro = 1, nucleo = 0.85, alinha = 'center', fonte = 'SG', peso = 700, giro = 0, sx = 1, sy = 1, brilho = 1, cheio = 0, espaco = 0 } = {}) {
      const faz = (k, z, w, st, al, fill) => { k.save(); k.setTransform(z, 0, 0, z, 0, 0); k.translate(X, Y); k.rotate(giro); k.scale(sx, sy); k.font = `${peso} ${tam}px ${fonte}`; k.letterSpacing = `${espaco}px`; k.textAlign = alinha; k.textBaseline = 'alphabetic'; k.lineJoin = 'round'; k.lineWidth = w; k.globalAlpha = clamp(al); if (fill) { k.fillStyle = st; k.fillText(s, 0, 0); } else { k.strokeStyle = st; k.strokeText(s, 0, 0); } k.restore(); };
      if (vidro && luz < 0.9) faz(ax, 1, lw, '#2b2f35', vidro * (1 - luz)); if (luz <= 0.01) return;
      if (cheio) faz(ax, 1, 0, cor, luz * cheio, 1); faz(ax, 1, lw, cor, luz); faz(ax, 1, lw * 0.44, mix(cor, '#ffffff', 0.86), luz * nucleo); faz(gx, 1 / 6, Math.max(8, lw * 1.4), cor, luz * brilho);
    },
    /** Só luz no ar: função que pinta no brilho. */
    luz(f) { gx.save(); gx.setTransform(1 / 6, 0, 0, 1 / 6, 0, 0); f(gx); gx.restore(); },
    fecha({ perto = 1, longe = 1, T = 0 } = {}) {
      x1.clearRect(0, 0, g1.width, g1.height); x1.filter = 'blur(3px)'; x1.drawImage(g, 0, 0); x1.filter = 'none'; x2.clearRect(0, 0, g2.width, g2.height); x2.filter = 'blur(8px)'; x2.drawImage(g, 0, 0, g2.width, g2.height); x2.filter = 'none';
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.globalCompositeOperation = 'lighter';
      for (let q = longe; q > 0; q -= 1) { x.globalAlpha = Math.min(1, q); x.drawImage(g2, 0, 0, W, H); } for (let q = perto; q > 0; q -= 1) { x.globalAlpha = Math.min(1, q) * 0.8; x.drawImage(g1, 0, 0, W, H); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.drawImage(a, 0, 0);
      if (chao) { const k = 1 / 3, hh = H - chao; rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, r.width, r.height); rx.filter = 'blur(2px)'; const f = 14; for (let y = 0; y < hh; y += f) { const s = Math.sin(y * 0.055 + T * 5) * (2 + y * 0.022) + Math.sin(y * 0.13 - T * 3.1) * 2.2; rx.drawImage(c, 0, Math.max(0, chao - (y + f) * 1.05), W, f, s * k, (chao + y) * k, W * k, f * k + 0.6); } rx.filter = 'none'; rx.globalCompositeOperation = 'destination-in'; const q = rx.createLinearGradient(0, chao * k, 0, H * k); q.addColorStop(0, `rgba(0,0,0,${molhado})`); q.addColorStop(1, 'rgba(0,0,0,0)'); rx.fillStyle = q; rx.fillRect(0, 0, r.width, r.height); x.clearRect(0, chao, W, hh); x.drawImage(r, 0, chao * k, W * k, hh * k, 0, chao, W, hh); }
    },
  }; return n;
}
/** Neon que liga falhando: acende, falha duas vezes e firma. */
export const falha = (t, em, forte = 1) => { const u = t - em; if (u < 0) return 0; if (u < 0.035) return forte; if (u < 0.07) return 0.12; if (u < 0.11) return 0.8 * forte; if (u < 0.135) return 0.25; return forte * (0.94 + 0.06 * Math.sin(u * 61)); };
/** Parede escura de academia à noite, com a luz da cena. */
export const parede = (css = '') => h(`<div class="fill" style="background:radial-gradient(120% 60% at 50% 40%,#16181d,#08090a 70%);${css}"></div>`);
export const pulso = (t, a, k = 6) => (t >= a ? Math.exp(-(t - a) * k) : 0);
export const bate = (T, f = 0.02) => 1 + SOM.bumbo(T) * f;
/** Sol dos anos 80, com frestas que descem. */
export function sol(d = 720) { const c = tela(d, d), x = c.getContext('2d'); c.className = 'abs'; return { el: c, desenha(t, a, b, corte = 1) { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, d, d); const g = x.createLinearGradient(0, 0, 0, d); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.arc(d / 2, d / 2, d / 2, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const p = (i + (t * 1.2) % 1) / 9, y = d * (0.38 + 0.66 * p); x.fillRect(0, y, d, d * 0.05 * p * corte); } } }; }
/** Chão de linhas em perspectiva, andando. */
export function grade(n, T, cor, y0, luz = 0.5, vel = 1) { const o = { cor, vidro: 0, nucleo: 0, brilho: 0.35, cap: 'butt' }; for (let i = -9; i <= 9; i++) n.tubo(`M${540 + i * 62} ${y0}L${540 + i * 420} ${H}`, { ...o, lw: 3, luz: luz * 0.7 }); for (let i = 0; i < 9; i++) { const q = ((i + (T * vel / BATIDA) % 1) / 9) ** 2.6, y = y0 + (H - y0) * q; n.tubo(`M0 ${y}H${W}`, { ...o, lw: 2 + 3 * q, luz: luz * (0.25 + q) }); } }
/** Imagem clara (logotipo) como tubo aceso; cores: lista para pintar da esquerda para a direita. */
export function placaImg(img, w) { const a = Math.round(w * img.naturalHeight / img.naturalWidth), c = tela(w, a), x = c.getContext('2d'); return { w, a, desenha(n, X, Y, { cores = ['#ffffff'], luz = 1, brilho = 1 } = {}) { x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, a); x.drawImage(img, 0, 0, w, a); x.globalCompositeOperation = 'source-in'; const g = x.createLinearGradient(0, 0, w, 0); cores.forEach((k, i) => g.addColorStop(cores.length > 1 ? i / (cores.length - 1) : 0, k)); x.fillStyle = g; x.fillRect(0, 0, w, a); n.x.globalAlpha = 0.16; n.x.drawImage(img, X, Y, w, a); n.x.globalAlpha = clamp(luz); n.x.drawImage(c, X, Y); n.x.globalAlpha = 1; if (luz > 0.01) n.luz((k) => { k.globalAlpha = clamp(luz * brilho); for (const d of [-5, 0, 5]) k.drawImage(c, X + d, Y + d * 0.6); k.globalAlpha = 1; }); } }; }
