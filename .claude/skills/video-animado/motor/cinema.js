// Peças de cinema: luz líquida, letreiro com luz volumétrica, brasas, câmera, formas que viram outras, textos com vida e o som da trilha.
import { CFG, W, H, BATIDA, clamp, lerp, ph, eo, eio, rng, h, br, rapido } from './base.js';
const D = document, tela = (w, h_, css = '') => { const c = D.createElement('canvas'); c.width = w; c.height = h_; c.className = 'abs'; c.style.cssText = css; return c; };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

/* ---------- som: lê o mapa.json que a trilha grava ---------- */
const mapa = await fetch('mapa.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
const marcaT = (n, i = 0) => mapa?.marcas.filter((m) => m.nome === n)[i]?.t;
const lido = (f, T) => { if (!mapa) return 0.5 * Math.exp(-(((T / BATIDA) % 1 + 1) % 1) * 4); const e = mapa.energia[f], x = clamp(T * mapa.fps, 0, e.length - 1.001), i = x | 0; return lerp(e[i], e[i + 1], x - i); };
/** Tudo em tempo do vídeo (T). grave, medio e agudo vão de 0 a ~1; bumbo e batida dão 1 no instante e caem. */
export const SOM = {
  mapa, marca: (n, i) => marcaT(n, i) ?? null, grave: (T) => lido('grave', T), medio: (T) => lido('medio', T), agudo: (T) => lido('agudo', T),
  batida: (T, cai = 5) => Math.exp(-(((T / BATIDA) % 1 + 1) % 1) * BATIDA * cai),
  bumbo(T, cai = 9) { if (!mapa) return SOM.batida(T, cai); let u = -9; for (const b of mapa.bumbos) { if (b > T) break; u = b; } return Math.exp(-(T - u) * cai); },
};

/* ---------- WebGL: um só contexto para tudo ---------- */
let gl, gc; const progs = {}, VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
function placa() { if (gl) return; gc = tela(16, 16); gl = gc.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false }); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); }
function prog(n, fs) {
  placa(); if (progs[n]) return progs[n]; const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;' + fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(`efeito ${n}: ${gl.getShaderInfoLog(o)}`); gl.attachShader(p, o); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; for (let i = 0, q = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < q; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = [gl.getUniformLocation(p, a.name), a.type]; } return (progs[n] = { p, u });
}
function passe(pr, un, w, h_, fb = null) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); if (!fb && (gc.width !== w || gc.height !== h_)) { gc.width = w; gc.height = h_; } gl.viewport(0, 0, w, h_); gl.useProgram(pr.p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); let t = 0;
  for (const k in un) { const a = pr.u[k]; if (!a) continue; const x = un[k]; if (a[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(a[0], t++); } else if (a[1] === gl.FLOAT) Array.isArray(x) ? gl.uniform1fv(a[0], x) : gl.uniform1f(a[0], x); else if (a[1] === gl.FLOAT_VEC2) gl.uniform2fv(a[0], x); else gl.uniform3fv(a[0], x.flat()); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function textura(w, h_, src) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h_, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, x] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[x]); return t; }
function alvo(w, h_) { const t = textura(w, h_), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h: h_ }; }

/* ---------- luz líquida: fundo de cor que escorre ---------- */
const RUIDO = 'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}';
const LIQ = RUIDO + `uniform vec2 r;uniform float t,s,e,d;uniform vec3 c[4];
void main(){vec2 p=(v-.5)*r/min(r.x,r.y)*e+s;float a=.55;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));p=m*p*vec2(1.,.62);
vec2 q=vec2(ns(p+t*.16),ns(p+vec2(5.2,1.3)-t*.13));vec2 w=p+d*q+vec2(t*.07,-t*.05);float n=ns(w*1.15)+.35*ns(w*2.1+q);n/=1.35;float f=ns(w*.8+vec2(9.,3.)+q*1.4);
n=smoothstep(.12,.88,n);vec3 k=mix(c[0],c[1],smoothstep(.0,.42,n));k=mix(k,c[2],smoothstep(.38,.72,n));k=mix(k,c[3],smoothstep(.66,1.,n)*smoothstep(.25,.75,f));k*=.93+.14*f;gl_FragColor=vec4(k,1.);}`;
/** Quatro tons da mesma luz, do fundo ao brilho. A cor muda de matiz junto com a claridade (laranja vai do vermelho ao amarelo), senão vira marrom. */
export function tons(c, forca = 1) {
  const [r, g, b] = rgb(c), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; let u = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; u *= 60; const v = (u < 70 || u > 330 ? -1 : 0.6) * forca;
  const f = (H_, S_, L_) => { S_ = clamp(S_); L_ = clamp(L_); H_ = ((H_ % 360) + 360) % 360; const q = (n) => { const k = (n + H_ / 30) % 12; return L_ - S_ * Math.min(L_, 1 - L_) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + [0, 8, 4].map((n) => Math.round(q(n) * 255).toString(16).padStart(2, '0')).join(''); };
  return [f(u + v * 21, s * 1.06, l * (1 - 0.4 * forca)), f(u + v * 9, s * 1.06, l * (1 - 0.13 * forca)), c, f(u - v * 13, s, l + 0.13 * forca)];
}
/** Fundo vivo. Chame `desenha(T, cores?)` a cada quadro. */
export function liquido({ cores, w = W, h: h_ = H, vel = 1, semente = 1, escala = 1.5, dobra = 1.7, css = 'left:0;top:0' } = {}) {
  const f = 4, c = tela(Math.ceil(w / f), Math.ceil(h_ / f), `${css};width:${w}px;height:${h_}px`), x = c.getContext('2d');
  return { el: c, desenha(T, k = cores) { const p = prog('liquido', LIQ); passe(p, { r: [w, h_], t: T * vel, s: semente * 7.31, e: escala, d: dobra, c: k.map(rgb) }, c.width, c.height); x.drawImage(gc, 0, 0); } };
}

/* ---------- letreiro: letras acesas, raios de luz, brilho e chão que reflete ---------- */
const RAIO = `uniform sampler2D m;uniform vec2 o;uniform float q;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec2 d=(o-v)*q/44.;vec2 p=v+d*hh(gl_FragCoord.xy);vec3 s=vec3(0.);float k=1.;for(int i=0;i<44;i++){vec4 a=texture2D(m,p);s+=a.rgb*k;k*=.962;p+=d;}gl_FragColor=vec4(s/19.,1.);}`;
const DESF = 'uniform sampler2D m;uniform vec2 d;void main(){vec4 s=texture2D(m,v)*.196;for(int i=1;i<6;i++){float f=float(i);float w=.172*exp(-f*f*.09)*.86;s+=(texture2D(m,v+d*f)+texture2D(m,v-d*f))*w;}gl_FragColor=s;}';
const FIM = RUIDO + `uniform sampler2D m,r,b,b2;uniform float y,luz,raio,t,agua,linha,nucleo;uniform vec3 f;
void main(){float baixo=step(v.y,y);vec2 p=v;float k=0.;if(baixo>.5){float g=y-v.y;k=g/max(y,.001);p.y=y+g*1.04;p.x+=(ns(vec2(v.x*7.,g*95.-t*1.4))-.5)*.03*agua*(.25+k*2.);p.y+=(ns(vec2(v.x*3.,g*50.+t))-.5)*.012*agua;}
vec4 a=texture2D(m,p);vec3 R=texture2D(r,p).rgb,B=texture2D(b,p).rgb,B2=texture2D(b2,p).rgb;vec3 ar=R*raio*1.9+B2*.85*luz;
vec3 letra=mix(a.rgb,vec3(1.),nucleo*.9*a.a)*(.75+1.7*luz);vec3 c=f*(.6+.4*v.y)+ar+B*1.05*luz;c=mix(c,max(letra,a.rgb*.3*a.a),a.a);
if(baixo>.5){float q=exp(-k*2.6);vec3 z=ar*.5+B*.4*luz+letra*a.a*.36;c=f*.5+z*q;}
c+=linha*exp(-abs(v.y-y)*1400.)*vec3(1.);c=1.-exp(-c*1.25);gl_FragColor=vec4(c,1.);}`;
let L;
/** Título de estreia. `pinta(ctx, T)` recebe o tempo do vídeo e desenha as letras em branco ou coloridas; cada letra ilumina o ar com a própria cor.
 *  chao: altura do chão em pixels. Chame desenha(T, { luz, raio, foco:[x,y], agua, linha, nucleo, fundo }). */
export function letreiro({ pinta, chao = H * 0.6, w = W, h: h_ = H } = {}) {
  const c = tela(w, h_, 'left:0;top:0'), x = c.getContext('2d'), a = tela(w, h_), ax = a.getContext('2d');
  return { el: c, desenha(T, { luz = 1, raio = 1, foco = [w / 2, chao], alcance = 0.92, agua = 1, linha = 0, nucleo = 1, fundo = '#050506' } = {}) {
    placa(); const g = prog('raio', RAIO), d = prog('desf', DESF), z = prog('fim', FIM); ax.clearRect(0, 0, w, h_); ax.save(); pinta(ax, T); ax.restore();
    const q = 4, lw = Math.ceil(w / q), lh = Math.ceil(h_ / q); if (!L || L.w !== lw || L.h !== lh) L = { w: lw, h: lh, a: alvo(lw, lh), b: alvo(lw, lh), c: alvo(lw, lh), d: alvo(lw / 2 | 0, lh / 2 | 0), e: alvo(lw / 2 | 0, lh / 2 | 0), t: textura(w, h_) };
    gl.bindTexture(gl.TEXTURE_2D, L.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a);
    passe(g, { m: L.t, o: [foco[0] / w, 1 - foco[1] / h_], q: alcance }, lw, lh, L.a.f); passe(d, { m: L.a.t, d: [1.2 / lw, 0] }, lw, lh, L.b.f); passe(d, { m: L.b.t, d: [0, 1.2 / lh] }, lw, lh, L.a.f);
    passe(d, { m: L.t, d: [1.3 / lw, 0] }, lw, lh, L.b.f); passe(d, { m: L.b.t, d: [0, 1.3 / lh] }, lw, lh, L.c.f);
    passe(d, { m: L.c.t, d: [6 / lw, 0] }, L.d.w, L.d.h, L.d.f); passe(d, { m: L.d.t, d: [0, 6 / lh] }, L.d.w, L.d.h, L.e.f); passe(d, { m: L.e.t, d: [9 / lw, 0] }, L.d.w, L.d.h, L.d.f); passe(d, { m: L.d.t, d: [0, 9 / lh] }, L.d.w, L.d.h, L.e.f);
    passe(z, { m: L.t, r: L.a.t, b: L.c.t, b2: L.e.t, y: 1 - chao / h_, luz, raio, t: T, agua, linha, nucleo, f: rgb(fundo) }, w, h_); x.drawImage(gc, 0, 0);
  } };
}
/** Pontos de luz: brasas que sobem, bolhas, poeira. Desenha por cima, somando luz. */
export function brasas({ n = 90, cor = ['#ffd9a0'], semente = 3, origem = [0, H, W, 0], sobe = 260, abre = 60, tam = [1.5, 5], vida = [1.2, 2.8], de = 0, jorro = 0, anel = false } = {}) {
  const c = tela(W, H, 'left:0;top:0;mix-blend-mode:screen;pointer-events:none'), x = c.getContext('2d'), r = rng(semente);
  const P = Array.from({ length: n }, (_, i) => ({ x: origem[0] + r() * origem[2], y: origem[1] + r() * origem[3], v: 0.4 + r() * 0.9, a: (r() - 0.5) * 2, s: lerp(...tam, r() ** 2), d: lerp(...vida, r()), f: r() * 6.28, i: jorro ? r() * 0.08 : r() * vida[1], c: cor[i % cor.length], k: r() }));
  return { el: c, desenha(t) {
    x.clearRect(0, 0, W, H); for (const p of P) { let u = t - de - p.i; if (u < 0) continue; if (!jorro) u %= p.d; if (u > p.d) continue; const q = u / p.d, fr = jorro ? (1 - Math.exp(-u * 3.2)) / 3.2 : u;
      const px = p.x + p.a * abre * (jorro ? fr * jorro : u) + Math.sin(u * 2.4 + p.f) * 14, py = p.y - sobe * p.v * (jorro ? fr * (0.5 + p.k) * jorro : u) + (jorro ? 180 * u * u : 0), al = Math.min(1, u * 12) * (1 - q) ** 1.2 * (0.65 + 0.35 * Math.sin(u * 23 + p.f)); x.globalAlpha = al; x.beginPath(); x.arc(px, py, p.s * (1 - q * 0.4), 0, 7);
      if (anel) { x.lineWidth = 2; x.strokeStyle = p.c; x.stroke(); } else { x.fillStyle = p.c; x.fill(); x.globalAlpha = al * 0.22; x.beginPath(); x.arc(px, py, p.s * 3.2, 0, 7); x.fill(); } } x.globalAlpha = 1;
  } };
}

/* ---------- formas que viram outras ---------- */
/** Um retângulo que passa por estados { x, y, w, h, r, cor, giro } (x e y no centro). Conteúdo dentro é recortado. */
export function forma(root, e, html = '') {
  const el = h(`<div class="abs" style="left:0;top:0;overflow:hidden;will-change:transform">${html}</div>`), s = { giro: 0, r: 0, op: 1, ...e }; root.append(el);
  const pinta = () => { const w = Math.max(0, s.w), a = Math.max(0, s.h); Object.assign(el.style, { width: `${w}px`, height: `${a}px`, borderRadius: `${Math.min(s.r, w / 2, a / 2)}px`, backgroundColor: s.cor ?? 'transparent', opacity: s.op, transform: `translate(${s.x - w / 2}px,${s.y - a / 2}px) rotate(${s.giro}deg)` }); }; pinta();
  /** Leva ao estado `p` começando em t e durando d. */
  const vai = (tl, p, t, d = 0.45, ease = 'expo.inOut') => { tl.to(s, { ...p, duration: d, ease, onUpdate: pinta }, t); rapido(tl.data + t, tl.data + t + d); };
  return { el, s, pinta, vai };
}
/** Revela `el` por um círculo de borda macia que abre de (x, y). */
export function iris(tl, el, x, y, t, d = 0.35, { macio = 60, fecha = false, ease = 'power3.in' } = {}) {
  const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + macio, s = { r: fecha ? R : 0 }, f = () => { const g = `radial-gradient(circle at ${x}px ${y}px,#000 ${Math.max(0, s.r - macio)}px,transparent ${s.r}px)`; el.style.webkitMaskImage = s.r >= R ? 'none' : g; el.style.maskImage = s.r >= R ? 'none' : g; }; f();
  tl.to(s, { r: fecha ? 0 : R, duration: d, ease, onUpdate: f }, t); rapido(tl.data + t, tl.data + t + d);
}
/** Câmera sobre um mundo maior que o quadro. poses: vai(tl, {x, y, z, giro}, t, d). `treme` dá a respiração da mão. */
export function camera(root, { treme = 1, semente = 1 } = {}) {
  const el = h('<div class="abs" style="left:0;top:0;width:0;height:0;transform-origin:0 0"></div>'), s = { x: W / 2, y: H / 2, z: 1, giro: 0 }; let bate = []; root.append(el);
  return { el, s, vai: (tl, p, t, d = 0.6, ease = 'expo.inOut') => { tl.to(s, { ...p, duration: d, ease }, t); }, /** pancada: tremor curto em t (tempo da cena) */ pancada: (t, f = 14) => bate.push([t, f]),
    desenha(t) { let dx = Math.sin(t * 1.1 + semente) * 5 * treme, dy = Math.cos(t * 0.83 + semente * 2) * 6 * treme, g = Math.sin(t * 0.6 + semente) * 0.22 * treme; for (const [a, f] of bate) if (t >= a) { const u = t - a, e = Math.exp(-u * 11) * f; dx += Math.sin(u * 95) * e; dy += Math.cos(u * 83) * e; g += Math.sin(u * 70) * e * 0.03; }
      el.style.transform = `translate(${W / 2 + dx}px,${H / 2 + dy}px) rotate(${s.giro + g}deg) scale(${s.z}) translate(${-s.x}px,${-s.y}px)`; } };
}

/* ---------- textos com vida ---------- */
/** Frases que rolam uma sobre a outra. lista: [[texto, tempo], ...]. Devolve { el, desenha(t) }. `css` posiciona a caixa. */
export function rolo(lista, { css = '', tam = 60, d = 0.32, gira = true } = {}) {
  const el = h(`<div class="abs" style="font-size:${tam}px;line-height:1.15;white-space:nowrap;${css}">${lista.map(([s]) => `<div class="abs" style="left:0;right:0;top:0">${s}</div>`).join('')}</div>`), n = [...el.children];
  return { el, desenha(t) { n.forEach((e, i) => { const a = eo(ph(t, lista[i][1], lista[i][1] + d)), z = lista[i + 1] ? eio(ph(t, lista[i + 1][1] - d * 0.35, lista[i + 1][1] + d * 0.5)) : 0, y = (1 - a) * tam * 1.1 - z * tam * 1.1, o = a * (1 - z); e.style.opacity = o; e.style.visibility = o < 0.01 ? 'hidden' : 'visible'; e.style.filter = o > 0.99 ? 'none' : `blur(${(1 - o) * tam * 0.09}px)`; e.style.transform = `translateY(${y}px)${gira ? ` scaleY(${1 - Math.abs(y) / tam * 0.45})` : ''}`; }); } };
}
/** Texto digitado com cursor. Devolve { el, desenha(t), teclas } — teclas são os tempos para o som `tecla()`. */
export function digitado(texto, { de = 0, cps = 16, semente = 5, cor = 'currentColor', css = '' } = {}) {
  const r = rng(semente), teclas = []; let t = de; for (const c of texto) { teclas.push(+t.toFixed(3)); t += (c === ' ' ? 1.5 : 0.65 + r() * 0.7) / cps; }
  const el = h(`<span style="white-space:pre;${css}"><span></span><span style="display:inline-block;width:.07em;height:1em;margin-left:.04em;vertical-align:-.14em;background:${cor}"></span></span>`), [a, k] = el.children;
  return { el, teclas, fim: t, desenha(q) { const n = teclas.filter((x) => x <= q).length; a.textContent = texto.slice(0, n); k.style.opacity = n && n < texto.length ? 1 : ((q - t) * 1.9) % 1 < 0.55 ? 1 : 0; } };
}
/** Número que roda como hodômetro. desenha(valor) aceita fração. */
export function hodometro(casas, tam, css = '') {
  const el = h(`<div class="abs" style="display:flex;font-size:${tam}px;line-height:1;height:1em;overflow:hidden;${css}">${'<div style="position:relative;width:.62em;height:1em"></div>'.repeat(casas)}</div>`), c = [...el.children]; c.forEach((x) => { x.innerHTML = Array.from({ length: 11 }, (_, i) => `<div style="position:absolute;left:0;right:0;text-align:center;top:${i}em">${i % 10}</div>`).join(''); });
  return { el, desenha(v) { c.forEach((x, i) => { const p = 10 ** (casas - 1 - i), b = v / p, u = i === casas - 1 ? b % 10 : (Math.floor(b) % 10) + clamp((v % p) - (p - 1)); x.style.transform = `translateY(${-u}em)`; x.style.opacity = v >= p || i === casas - 1 ? 1 : 0; }); } };
}
/** Texto em volta de um círculo, com o espaço certo de cada letra. Mexa em el.style.rotate. */
export function roda(texto, raio, tam, css = '') {
  const x = tela(1, 1).getContext('2d'); x.font = `700 100px ${getComputedStyle(D.documentElement).getPropertyValue('--titulo')}`; const w = [...texto].map((c) => x.measureText(c).width + 3), t = w.reduce((a, b) => a + b); let u = 0;
  return h(`<div class="abs" style="width:0;height:0;${css}">${[...texto].map((c, i) => { const g = ((u + w[i] / 2) / t) * 360; u += w[i]; return `<div class="abs" style="left:0;top:0;font-size:${tam}px;line-height:1;transform-origin:0 0;transform:rotate(${g}deg) translate(-50%,${-raio}px)">${c === ' ' ? '&nbsp;' : c}</div>`; }).join('')}</div>`);
}
/** Letras gigantes como barras de equalizador: desenha(t, i => altura de 0 a 1). */
export function barras(texto, { tam = 300, css = '', cor = '#fff' } = {}) { const el = h(`<div class="abs" style="display:flex;align-items:flex-end;font-size:${tam}px;line-height:.78;color:${cor};${css}">${[...texto].map((c) => `<span style="display:inline-block;transform-origin:50% 100%">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div>`), n = [...el.children]; return { el, desenha(f) { n.forEach((e, i) => { e.style.transform = `scaleY(${f(i)})`; }); } }; }
