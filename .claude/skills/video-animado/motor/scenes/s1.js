// Ponto de partida: duas cenas curtas que mostram o básico. Apague e escreva as suas.
import { C, ACAO, W, H, scene, h, chars, phone, at, tap, wave, enter, ph, eo, back, br } from '../lib.js';

/* 0–2 s · título em que cada letra cai no lugar */
scene('abertura', 0, 2.5, (root, tl) => {
  root.style.background = ACAO;
  const t1 = h(`<div class="head" style="top:${H * 0.4}px;right:0;font-size:${Math.min(W, H) * 0.17}px;text-align:center;left:0">${chars('o texto faz\no que diz')}</div>`); root.append(t1);
  tl.from(t1.querySelectorAll('.ch'), { y: -H * 0.6, rotation: (i) => (i % 2 ? 30 : -30), duration: 0.6, stagger: 0.03, ease: 'bounce.out' }, 0.05);
});

/* 2–6 s · celular, toque e contagem */
scene('tela', 2, 6.1, (root, tl) => {
  root.style.background = C.bg; enter(root, tl, W / 2, H / 2);
  const p = phone(`<div class="abs t" style="left:20px;top:66px;font-size:33px">Hoje</div><div class="card" style="left:16px;top:126px;width:358px;height:220px"><div class="abs sub" style="left:18px;top:18px;font:500 16px var(--texto)">Total</div><div class="abs t num n" style="left:18px;top:60px;font-size:84px">0</div></div>`, 0);
  root.append(p);
  tl.from(p, { y: H * 1.3, rotation: -8, duration: 0.7, ease: 'back.out(1.2)' }, 0.15);
  tap(root, tl, ...at(195, 236), 2);
  return (t) => { p.querySelector('.n').textContent = br(1234 * eo(ph(t, 0.8, 2))); p.querySelector('.card').style.transform = `scale(${1 + 0.06 * Math.sin(ph(t, 2, 2.3) * Math.PI)})`; };
});
