import * as THREE from 'three';
import { C, scene, h, ic, chars, phone, at, tap, wave, enter, bodyMap, flame, chameleon, blink, clamp, lerp, ph, eo, eio, back, br, mix, rng, LEAF_L, LEAF_R, TAIL, SMILE } from '../lib.js';

/* 28–31 s · cada treino pinta o corpo */
scene('corpo', 28, 31.5, (root, tl) => {
  root.style.background = C.bg; enter(root, tl, 540, 1150, 0.35);
  const DIAS = [['SEG', 'dumbbell', C.purple, ['chest', 'triceps', 'shoulders']], ['TER', 'run', C.blue, ['quads', 'calves', 'hamstrings']], ['QUA', 'weight-lifter', C.red, ['biceps', 'forearms', 'traps']], ['QUI', 'dumbbell', C.purple, ['back', 'lowerBack']], ['SEX', 'home-variant', C.green, ['abs', 'glutes', 'adductors']]];
  const gl = h('<div class="fill"></div>'); root.append(gl);
  // título pintado a pincel
  const mk = `<mask id="pm" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="480"><path class="bs" d="M20 150 C300 110 700 180 1060 120 C1090 200 60 190 30 270 C300 240 800 300 1060 250 C1080 330 80 320 40 390 C400 360 700 420 1050 370" fill="none" stroke="#fff" stroke-width="150" stroke-linecap="round" stroke-linejoin="round"/></mask>`;
  root.append(h(`<svg class="abs" style="left:0;top:0" width="1080" height="480"><defs>${mk}<linearGradient id="pg"><stop offset="0" stop-color="${C.purple}"/><stop offset=".3" stop-color="${C.blue}"/><stop offset=".65" stop-color="${C.red}"/><stop offset="1" stop-color="${C.green}"/></linearGradient></defs><g mask="url(#pm)" font-family="SG" font-weight="700" letter-spacing="-6"><text x="62" y="232" font-size="150" fill="#fff">o treino</text><text x="62" y="388" font-size="178" fill="url(#pg)">pinta você</text></g></svg>`));
  const bs = root.querySelector('.bs'), BL = bs.getTotalLength();
  const A = bodyMap('front', 1040), B = bodyMap('back', 1040); const st = h('<div class="abs" style="left:0;top:500px;width:1080px;height:1040px;display:flex;justify-content:center;gap:60px"></div>'); st.append(A.el, B.el); root.append(st);
  tl.from([A.el, B.el], { y: 260, scale: 0.8, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(1.3)' }, 0.12);
  const bar = h(`<div class="abs" style="left:50px;top:1610px;width:980px;display:flex;justify-content:space-between">${DIAS.map(([d, i, c]) => `<div class="dd" style="width:176px;height:196px;border-radius:46px;background:${C.card};border:3px solid ${C.border};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px"><span class="ii">${ic(i, 82, C.sub)}</span><span class="nn" style="font:600 32px SG;color:${C.sub}">${d}</span></div>`).join('')}</div>`); root.append(bar);
  const dd = [...bar.children]; tl.from(dd, { y: 300, duration: 0.4, stagger: 0.05, ease: 'back.out(1.6)' }, 0.25);
  const R = rng(11);
  const drops = DIAS.flatMap(([, , c], i) => Array.from({ length: 16 }, () => { const s = 10 + R() * 34, n = h(`<div class="abs" style="left:0;top:0;width:${s}px;height:${s}px;border-radius:50%;background:${c}"></div>`); root.append(n); return { n, i, x: 300 + R() * 480, y: [820, 1250, 860, 850, 980][i] + R() * 80, a: R() * 6.28, v: 260 + R() * 620 }; }));
  const T0 = 0.5, DT = 0.5;
  return (t) => {
    bs.setAttribute('stroke-dasharray', `${BL} ${BL}`); bs.setAttribute('stroke-dashoffset', BL * (1 - ph(t, 0.35, 1.5)));
    let cur = -1;
    DIAS.forEach(([, , c, ms], i) => { const s = T0 + i * DT, on = t >= s; if (on) cur = i; ms.forEach((m, j) => { const l = back(ph(t, s + j * 0.05, s + j * 0.05 + 0.2), 1); const w = mix('#ffffff', c, ph(t, s + 0.06, s + 0.32)); A.paint(m, w, clamp(l)); B.paint(m, w, clamp(l)); });
      const k = on ? (1 - ph(t, s, s + 0.25)) ** 2 : 0; dd[i].style.background = on ? c : C.card; dd[i].style.borderColor = on ? c : C.border; dd[i].querySelector('.mdi').style.color = on ? C.bg : C.sub; dd[i].querySelector('.nn').style.color = on ? C.bg : C.sub; dd[i].style.scale = 1 + k * 0.18; });
    const last = T0 + cur * DT, k = cur >= 0 ? (1 - ph(t, last, last + 0.3)) ** 2 : 0; st.style.transform = `scale(${1 + k * 0.025})`;
    gl.style.background = cur >= 0 ? `radial-gradient(circle at 50% 54%,${DIAS[cur][2]}55,transparent 60%)` : '';
    drops.forEach((d) => { const u = (t - T0 - d.i * DT) / 0.6; d.n.style.display = u > 0 && u < 1 ? 'block' : 'none'; d.n.style.transform = `translate(${d.x + Math.cos(d.a) * d.v * eo(u)}px,${d.y + Math.sin(d.a) * d.v * eo(u) + 340 * u * u}px) scale(${1 - u * u})`; });
  };
});

/* 31–35 s · sequência */
scene('sequencia', 31, 35.5, (root, tl) => {
  root.style.background = C.orange; enter(root, tl, 540, 1700, 0.42);
  const head = h(`<div class="head">${chars('não deixa\napagar')}</div>`); root.append(head); const hc = [...head.querySelectorAll('.ch')];
  tl.from(hc, { opacity: 0, y: 70, scaleY: 1.9, transformOrigin: '50% 100%', duration: 0.35, stagger: 0.03, ease: 'back.out(1.8)' }, 0.4);
  const cols = [C.green, C.purple, C.blue, C.blue, C.purple, C.green, C.red, C.purple, C.blue, null, C.blue, C.purple, C.red, C.green, C.purple, C.blue, C.blue, C.purple, C.green, C.red, C.purple, C.blue];
  const cells = []; for (let i = 0; i < 35; i++) { const d = i - 1; cells.push(d < 0 || d > 30 ? '' : d); }
  const p = phone(`<div class="abs t" style="left:20px;top:66px;font-size:33px">Sequência</div><div class="abs sub" style="right:20px;top:78px;font:500 16px Inter">Dezembro</div>
    <div class="abs t num wk" style="left:0;width:390px;top:372px;text-align:center;font-size:32px">7 semanas</div><div class="abs sub" style="left:0;width:390px;top:410px;text-align:center;font:500 16px Inter">21 dias de cor em dezembro</div>
    <div class="card" style="left:16px;top:446px;width:358px;height:300px"><div class="abs" style="left:14px;top:12px;width:330px;display:grid;grid-template-columns:repeat(7,1fr);row-gap:8px;justify-items:center">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<span class="sub" style="font:500 14px/22px Inter">${d}</span>`).join('')}${cells.map((d) => `<div style="width:42px;height:42px;display:flex;align-items:center;justify-content:center">${d === '' ? '' : `<div class="cl" data-d="${d}" style="width:38px;height:38px;border-radius:50%;${d < 22 ? `background:${cols[d] ?? C.line}` : `border:1.5px solid ${C.border}`}"></div>`}</div>`).join('')}</div></div>`, 4);
  root.append(p);
  tl.fromTo(p, { y: 716 + 1500, rotationZ: 8 }, { y: 716, rotationZ: 0, duration: 0.65, ease: 'back.out(1.1)' }, 0.1);
  const cl = [...p.querySelectorAll('.cl')]; tl.from(cl.slice(0, 21), { scale: 0, duration: 0.3, stagger: 0.05, ease: 'back.out(2.5)' }, 1.0).from(cl.slice(22), { opacity: 0, duration: 0.4 }, 1.6);
  gsap.set(cl[21], { scale: 0 }); tl.to(cl[21], { scale: 1.25, duration: 0.18, ease: 'back.out(3)' }, 2.5).to(cl[21], { scale: 1.08, duration: 0.2 }, 2.7).set(cl[21], { boxShadow: '0 0 0 3px #fff' }, 2.5);
  const wrap = h('<div class="abs" style="left:540px;top:1022px;width:0;height:0"></div>'); root.append(wrap);
  const fl = flame(430); fl.style.cssText += 'position:absolute;left:-215px;top:-506px'; wrap.append(fl); const num = h(`<div class="abs t num" style="left:-235px;width:470px;top:-200px;text-align:center;font-size:164px;line-height:170px;color:${C.bg}">6</div>`); wrap.append(num);
  const fo = fl.querySelector('.fo'), fi = fl.querySelector('.fi');
  const R = rng(3), sp = Array.from({ length: 34 }, (_, i) => { const s = 8 + R() * 20, n = h(`<div class="abs" style="left:0;top:0;width:${s}px;height:${s}px;border-radius:50%;background:${['#ffd35c', '#ff9d2e', '#ff5140', '#fff6d6'][i % 4]}"></div>`); root.append(n); return { n, x: 540 + (R() - 0.5) * 300, y: 900 + R() * 100, vx: (R() - 0.5) * 900, vy: -500 - R() * 900, b: i % 2 }; });
  return (t) => {
    const ig = back(ph(t, 0.62, 0.95), 2.4), jump = t > 2.5 ? Math.exp(-(t - 2.5) * 5) : 0, f1 = Math.sin(t * 11), f2 = Math.sin(t * 17 + 1);
    wrap.style.transform = `scale(${ig * (1 + jump * 0.34 * Math.cos((t - 2.5) * 16))})`; wrap.style.opacity = t > 0.62 ? 1 : 0;
    fo.style.transformOrigin = '50px 116px'; fi.style.transformOrigin = '50px 112px'; fo.style.transform = `scale(${1 + f2 * 0.018},${1 + f1 * 0.05}) skewX(${f1 * 2.6}deg)`; fi.style.transform = `scale(${1 + f1 * 0.03},${1 + f2 * 0.07}) skewX(${-f2 * 3}deg)`;
    const v = t < 2.5 ? Math.round(6 * eo(ph(t, 0.7, 1.5))) : 7; num.textContent = v; p.querySelector('.wk').textContent = `${v} semanas`;
    sp.forEach((s) => { const u = t - (s.b ? 2.52 : 0.68); s.n.style.display = u > 0 && u < 0.9 ? 'block' : 'none'; s.n.style.transform = `translate(${s.x + s.vx * u}px,${s.y + s.vy * u + 1500 * u * u}px) scale(${1 - u / 0.9})`; });
    if (t > 1) hc.forEach((c, i) => { const n = Math.sin(t * 13 + i * 2.1) * Math.sin(t * 7.3 + i); c.style.transform = `translateY(${n * 5}px) scale(1,${1 + n * 0.07})`; c.style.transformOrigin = '50% 100%'; });
  };
});

/* 35–39 s · medalhas em 3D */
const METAL = { bronze: 0xc87a3f, prata: 0xc9d0d8, ouro: 0xf2b632, platina: 0xa9cfe6 };
const MEDALS = [['Primeiro Km', 'bronze', C.blue, 1], ['Língua Rápida', 'prata', C.blue, 1], ['10K na Pele', 'ouro', C.blue, 1], ['Meia Camaleão', 'platina', C.blue, 0], ['Primeira Anilha', 'bronze', C.purple, 1], ['Tonelada', 'ouro', C.purple, 1], ['Primeiro WOD', 'bronze', C.red, 1], ['Cem Burpees', 'prata', C.red, 0], ['Sala Vira Box', 'bronze', C.green, 1], ['Prato Colorido', 'prata', C.orange, 1], ['Sete Dias Verdes', 'prata', C.green, 1], ['Camaleão Completo', 'platina', '#ffffff', 0]];
function envMap(rd) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x101215);
  const box = (w, hh, x, y, z, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(6, 3, 0, 7, 3, 9); box(2, 8, -7, 1, 4, 7); box(1.4, 8, 7, 0, 3, 6); box(8, 1.2, 0, -6, 4, 2.2, 0xffc890); box(3, 3, 3, 3, 8, 2.4); box(10, 4, 0, 0, -8, 1.4, 0x8fb7ff); box(5, 6, -1.5, 2, 9, 1.5); box(2.4, 2.4, 2.4, -3, 9, 0.9);
  const g = new THREE.PMREMGenerator(rd); const t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}
const V = (x, y) => new THREE.Vector2((x - 512) / 230, -(y - 450) / 230);
function leafShape(left) { const s = new THREE.Shape(), m = (x) => (left ? x : 1024 - x), P = (x, y) => V(m(x), y); const K = 0.5523; const a = P(325, 292); s.moveTo(a.x, a.y);
  const c = (x1, y1, x2, y2, x, y) => { const [p, q, r] = [P(x1, y1), P(x2, y2), P(x, y)]; s.bezierCurveTo(p.x, p.y, q.x, q.y, r.x, r.y); };
  c(325 + 176 * K, 292, 501, 467 - 176 * K, 501, 467); const l = P(501, 608); s.lineTo(l.x, l.y); c(501 - 176 * K, 608, 325, 435 + 174 * K, 325, 435); s.lineTo(a.x, a.y); return s; }
function svgCurve(d, n = 90) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength(); return new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength(L * i / n), v = V(q.x, q.y); return new THREE.Vector3(v.x, v.y, 0); })); }
const G = {};
function geos() {
  const sh = new THREE.Shape(); const N = 72; for (let i = 0; i <= N * 4; i++) { const a = i / (N * 4) * Math.PI * 2, r = 1.42 + 0.028 * Math.cos(a * N); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
  G.disc = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 6 }); G.disc.translate(0, 0, -0.08);
  G.rim = new THREE.TorusGeometry(1.2, 0.055, 14, 90); G.rim2 = new THREE.TorusGeometry(1.36, 0.04, 12, 90); G.dots = Array.from({ length: 28 }, (_, i) => i / 28 * Math.PI * 2); G.dot = new THREE.SphereGeometry(0.035, 10, 8);
  G.leaf = [true, false].map((l) => { const g = new THREE.ExtrudeGeometry(leafShape(l), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 }); return g; });
  G.tail = new THREE.TubeGeometry(svgCurve(TAIL), 120, 0.042, 10); G.smile = new THREE.TubeGeometry(svgCurve(SMILE), 40, 0.042, 10); G.eye = new THREE.CylinderGeometry(0.222, 0.222, 0.03, 40).rotateX(Math.PI / 2); G.pup = new THREE.SphereGeometry(0.105, 24, 16);
  G.rib = (() => { const f = (dir) => { const s = new THREE.Shape(); s.moveTo(dir * 0.05, 0); s.lineTo(dir * 0.78, 1.75); s.lineTo(dir * 0.02, 1.75); s.lineTo(-dir * 0.42, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); }; return [f(1), f(-1)]; })();
}
function medal(metal, ribbon, on) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const m = new THREE.MeshStandardMaterial({ color: on ? METAL[metal] : 0x3a3f45, metalness: on ? 1 : 0.6, roughness: on ? 0.24 : 0.62 }), face = new THREE.MeshStandardMaterial({ color: new THREE.Color(on ? METAL[metal] : 0x2b2f34).multiplyScalar(on ? 0.8 : 1), metalness: on ? 1 : 0.5, roughness: 0.42 }), enamel = new THREE.MeshPhysicalMaterial({ color: on ? ribbon : 0x43484e, metalness: 0.15, roughness: 0.38, clearcoat: on ? 1 : 0, clearcoatRoughness: 0.18 }), dark = new THREE.MeshStandardMaterial({ color: on ? 0x14161a : 0x1b1e22, metalness: 0.4, roughness: 0.6 });
  const rm = new THREE.MeshStandardMaterial({ color: on ? ribbon : 0x33373c, metalness: 0, roughness: 0.7, side: THREE.DoubleSide }), rm2 = rm.clone(); rm2.color.multiplyScalar(0.66);
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; spin.add(o); return o; };
  add(G.disc, m); for (const s of [1, -1]) { add(new THREE.CircleGeometry(1.2, 64), face, 0, 0, s * 0.134, s < 0 ? Math.PI : 0); const f = new THREE.Group(); f.rotation.y = s < 0 ? Math.PI : 0; spin.add(f); const a = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); f.add(o); }; a(G.rim, m, 0, 0, 0.13); a(G.rim2, m, 0, 0, 0.13); G.leaf.forEach((l) => a(l, enamel, 0, 0, 0.13)); a(G.tail, dark, 0, 0, 0.225); a(G.smile, dark, 0, 0, 0.225); const e = V(620, 415); a(G.eye, dark, e.x, e.y, 0.232); a(G.pup, enamel, e.x + 0.05, e.y + 0.05, 0.235); }
  const rg = new THREE.Group(); rg.position.y = 1.08; spin.add(rg); const r1 = new THREE.Mesh(G.rib[1], rm2), r2 = new THREE.Mesh(G.rib[0], rm); r1.position.z = -0.05; rg.add(r1, r2); return { g, spin, rg };
}
scene('medalhas', 35, 39.5, (root, tl) => {
  root.style.background = C.bg; enter(root, tl, 540, 900, 0.4);
  root.append(h(`<div class="fill" style="background:radial-gradient(circle at 50% 46%,#26313f,#0b0c0d 62%)"></div>`));
  const rays = h(`<div class="abs" style="left:-460px;top:-160px;width:2000px;height:2000px;opacity:.13;background:repeating-conic-gradient(#fff 0 6deg,transparent 6deg 18deg);-webkit-mask-image:radial-gradient(circle,#000 0,transparent 58%);mask-image:radial-gradient(circle,#000 0,transparent 58%)"></div>`); root.append(rays);
  const rd = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); rd.setSize(1080, 1920); rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.05; rd.domElement.className = 'abs'; rd.domElement.style.cssText += 'left:0;top:0';
  const sc = new THREE.Scene(); geos(); sc.environment = envMap(rd);
  const cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.1, 100); cam.position.z = 20; const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 8); sc.add(key);
  const U = 1920 / (2 * 20 * Math.tan(15 * Math.PI / 180)); const X = (px) => (px - 540) / U, Y = (py) => (960 - py) / U;
  const ms = MEDALS.map(([, m, r, on]) => { const o = medal(m, r, on); sc.add(o.g); return o; });
  // língua por trás da medalha
  const tg = h(`<svg class="fill" width="1080" height="1920"><path class="lg" fill="none" stroke="${C.red}" stroke-width="44" stroke-linecap="round"/><circle class="lt" r="58" fill="${C.red}"/></svg>`); root.append(tg, rd.domElement);
  const cb = h('<div class="abs" style="left:60px;top:1330px;width:460px;height:389px;transform-origin:50% 100%"></div>'); root.append(cb); const ch = chameleon({ size: 460, color: C.blue }); cb.append(ch.el);
  const shine = 'background:linear-gradient(100deg,#a9b1b9 0,#fff 28%,#aab2ba 45%,#fff 55%,#a9b1b9 80%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent';
  const nm = h(`<div class="abs t" style="left:0;width:1080px;top:1430px;text-align:center;font-size:150px;line-height:160px;${shine}">Língua Rápida</div>`), sb = h(`<div class="abs" style="left:0;width:1080px;top:1610px;text-align:center;font:500 54px Inter;color:#fff">5 km corridos de uma vez</div>`); root.append(nm, sb);
  const hd = h(`<div class="head" style="color:#fff;${shine}">coleciona<br>metal</div>`), ct = h(`<div class="abs t num" style="right:66px;top:112px;font-size:150px;color:#fff;text-align:right">9<span style="color:${C.sub};font-size:80px">/12</span></div>`); root.append(hd, ct);
  const lbl = h('<div class="fill"></div>'); root.append(lbl); const slot = (i) => [200 + (i % 3) * 340, 668 + Math.floor(i / 3) * 330];
  const ls = MEDALS.map(([n, , , on], i) => { const [x, y] = slot(i); const e = h(`<div class="abs" style="left:${x - 170}px;top:${y + 124}px;width:340px;text-align:center;white-space:nowrap;font:600 32px SG;letter-spacing:-.02em;color:${on ? '#fff' : C.sub}">${on ? '' : ic('lock', 28, C.sub, 'margin-right:6px;vertical-align:-3px')}${n}</div>`); lbl.append(e); return e; });
  gsap.set([nm, sb, hd, ct, ...ls], { autoAlpha: 0 });
  tl.fromTo(nm, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' }, 1.5).fromTo(sb, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 1.62).to([nm, sb], { autoAlpha: 0, y: 80, duration: 0.2 }, 2.1)
    .fromTo([hd, ct], { autoAlpha: 0, y: -80 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'back.out(1.6)', stagger: 0.08 }, 2.3).to(ls, { autoAlpha: 1, duration: 0.25, stagger: 0.035 }, 2.55);
  const M0 = [418, 1450]; // boca, no quadro
  return (t) => {
    rays.style.transform = `rotate(${t * 14}deg)`; nm.style.backgroundPosition = `${lerp(140, -40, ph(t, 1.35, 2.2))}% 0`; hd.style.backgroundPosition = `${lerp(160, -60, ph(t, 2.4, 3.8))}% 0`;
    // medalha principal
    const fly = [lerp(1350, 800, eo(ph(t, 0.15, 0.7))), lerp(300, 620, eo(ph(t, 0.15, 0.7))) + Math.sin(t * 7) * 20], pull = back(ph(t, 1.08, 1.42), 1.5), g = eio(ph(t, 2.08, 2.55)), s1 = slot(1);
    let x = lerp(fly[0], 540, pull), y = lerp(fly[1], 900, pull), k = lerp(0.95, 1.72, pull); x = lerp(x, s1[0], g); y = lerp(y, s1[1], g); k = lerp(k, 0.44, g);
    const sw = (i) => { const u = ph(t, 2.95 + (i % 3 + Math.floor(i / 3)) * 0.09, 3.65 + (i % 3 + Math.floor(i / 3)) * 0.09); return eio(u) * Math.PI * 2; };
    const mr = t < 1.08 ? t * 5.2 : lerp(1.08 * 5.2, Math.PI * 4, eo(ph(t, 1.08, 1.9))); 
    ms.forEach((m, i) => { const [sx, sy] = slot(i);
      if (i === 1) { m.g.position.set(X(x), Y(y), 0); m.g.scale.setScalar(k * 1.02); m.rg.scale.y = lerp(1, 0.5, g); m.spin.rotation.y = mr + sw(i) + (t > 1.9 ? Math.sin((t - 1.9) * 2.4) * 0.22 * (1 - ph(t, 2.7, 3)) : 0); }
      else { const u = ph(t, 2.2 + i * 0.03, 2.7 + i * 0.03), b = back(u, 1.4); m.g.visible = u > 0; m.g.position.set(X(sx), Y(sy), 0); m.g.scale.setScalar(Math.max(0.001, 0.44 * b)); m.rg.scale.y = 0.5; m.spin.rotation.y = (1 - eo(u)) * -7 + sw(i); }
      m.spin.rotation.x = 0.06; });
    rd.render(sc, cam);
    // camaleão e língua
    const inn = back(ph(t, 0.35, 0.62), 1.6), out = ph(t, 1.4, 1.58) ** 2; cb.style.transform = `translateY(${(1 - inn) * 700 + out * 700}px) scale(${1 + (t > 0.85 && t < 1 ? -0.05 : 0)},${1 - (t > 0.85 && t < 1 ? 0.07 : 0)})`;
    const dx = x - M0[0], dy = y - M0[1], D = Math.hypot(dx, dy) || 1; ch.set({ x: clamp(dx / 300, -1, 1), y: clamp(dy / 400, -1, 1), open: blink(t, [0.72]), color: C.blue });
    const len = t < 1 ? ph(t, 0.98, 1.08) : t < 1.08 ? lerp(ph(t, 0.98, 1.08), 1, 0) : 1; const vis = t > 0.98 && t < 1.45; tg.style.display = vis ? 'block' : 'none';
    if (vis) { const e = t < 1.08 ? ph(t, 0.98, 1.08) : lerp(1, 0, ph(t, 1.3, 1.45)); const tx = M0[0] + dx * e, ty = M0[1] + dy * e; const wob = t > 1.08 ? Math.sin(t * 60) * 26 * (1 - ph(t, 1.08, 1.3)) : 0; tg.querySelector('.lg').setAttribute('d', `M${M0} Q${(M0[0] + tx) / 2 + wob} ${(M0[1] + ty) / 2 + wob} ${tx} ${ty}`); tg.querySelector('.lt').setAttribute('cx', tx); tg.querySelector('.lt').setAttribute('cy', ty); }
  };
});
