// Medalha do app em 3D: disco com serrilha, folhas de esmalte, fita e luz de estúdio.
import * as THREE from 'three';
import { C, TAIL, SMILE } from './lib.js';
const METAL = { bronze: 0xc87a3f, prata: 0xc9d0d8, ouro: 0xf2b632, platina: 0xa9cfe6 };

export function envMap(rd) {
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
export function geos() {
  const sh = new THREE.Shape(); const N = 72; for (let i = 0; i <= N * 4; i++) { const a = i / (N * 4) * Math.PI * 2, r = 1.42 + 0.028 * Math.cos(a * N); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
  G.disc = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 6 }); G.disc.translate(0, 0, -0.08);
  G.rim = new THREE.TorusGeometry(1.2, 0.055, 14, 90); G.rim2 = new THREE.TorusGeometry(1.36, 0.04, 12, 90); G.dots = Array.from({ length: 28 }, (_, i) => i / 28 * Math.PI * 2); G.dot = new THREE.SphereGeometry(0.035, 10, 8);
  G.leaf = [true, false].map((l) => { const g = new THREE.ExtrudeGeometry(leafShape(l), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 }); return g; });
  G.tail = new THREE.TubeGeometry(svgCurve(TAIL), 120, 0.042, 10); G.smile = new THREE.TubeGeometry(svgCurve(SMILE), 40, 0.042, 10); G.eye = new THREE.CylinderGeometry(0.222, 0.222, 0.03, 40).rotateX(Math.PI / 2); G.pup = new THREE.SphereGeometry(0.105, 24, 16);
  G.rib = (() => { const f = (dir) => { const s = new THREE.Shape(); s.moveTo(dir * 0.05, 0); s.lineTo(dir * 0.78, 1.75); s.lineTo(dir * 0.02, 1.75); s.lineTo(-dir * 0.42, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); }; return [f(1), f(-1)]; })();
}
export function medal(metal, ribbon, on) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const m = new THREE.MeshStandardMaterial({ color: on ? METAL[metal] : 0x3a3f45, metalness: on ? 1 : 0.6, roughness: on ? 0.24 : 0.62 }), face = new THREE.MeshStandardMaterial({ color: new THREE.Color(on ? METAL[metal] : 0x2b2f34).multiplyScalar(on ? 0.8 : 1), metalness: on ? 1 : 0.5, roughness: 0.42 }), enamel = new THREE.MeshPhysicalMaterial({ color: on ? ribbon : 0x43484e, metalness: 0.15, roughness: 0.38, clearcoat: on ? 1 : 0, clearcoatRoughness: 0.18 }), dark = new THREE.MeshStandardMaterial({ color: on ? 0x14161a : 0x1b1e22, metalness: 0.4, roughness: 0.6 });
  const rm = new THREE.MeshStandardMaterial({ color: on ? ribbon : 0x33373c, metalness: 0, roughness: 0.7, side: THREE.DoubleSide }), rm2 = rm.clone(); rm2.color.multiplyScalar(0.66);
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; spin.add(o); return o; };
  add(G.disc, m); for (const s of [1, -1]) { add(new THREE.CircleGeometry(1.2, 64), face, 0, 0, s * 0.134, s < 0 ? Math.PI : 0); const f = new THREE.Group(); f.rotation.y = s < 0 ? Math.PI : 0; spin.add(f); const a = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); f.add(o); }; a(G.rim, m, 0, 0, 0.13); a(G.rim2, m, 0, 0, 0.13); G.leaf.forEach((l) => a(l, enamel, 0, 0, 0.13)); a(G.tail, dark, 0, 0, 0.225); a(G.smile, dark, 0, 0, 0.225); const e = V(620, 415); a(G.eye, dark, e.x, e.y, 0.232); a(G.pup, enamel, e.x + 0.05, e.y + 0.05, 0.235); }
  const rg = new THREE.Group(); rg.position.y = 1.08; spin.add(rg); const r1 = new THREE.Mesh(G.rib[1], rm2), r2 = new THREE.Mesh(G.rib[0], rm); r1.position.z = -0.05; rg.add(r1, r2); return { g, spin, rg };
}