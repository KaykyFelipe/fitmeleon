// 40,8 a 47,4 s · os 62 movimentos do app, todos treinando. A câmera sobe até virarem pontos de luz, e os pontos escrevem a palavra
import { C, W, H, BATIDA as B, SOM, scene, h, chars, ph, eo, eio, back, clamp, lerp, mix, rapido, rep } from '../lib.js';
import { mosaico } from '../mosaico.js';
import { K, pulso } from '../neon.js';
scene('sessenta', K(25) - 0.02, K(29) + 0.02, (root, tl) => {
  const T0 = K(25) - 0.02, HIT = K(28, 1.57), mo = mosaico({ palavra: 'FÍSICO', centro: 54, corCentro: C.green }); root.style.background = '#08090a'; root.append(mo.el);
  const veu = h('<div class="fill" style="background:radial-gradient(74% 34% at 50% 48%,#08090af2 45%,transparent)"></div>'), t1 = h(`<div class="abs t num" style="left:0;top:560px;width:1080px;text-align:center;font-size:640px;line-height:.8;letter-spacing:-.06em">62</div>`), t2 = h(`<div class="abs t" style="left:0;top:1100px;width:1080px;text-align:center;font-size:150px">${chars('movimentos.')}</div>`); root.append(veu, t1, t2); const EN = K(25, 2);
  tl.fromTo(t1, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.2, ease: 'power3.in' }, EN - T0 - 0.16).from(t2.querySelectorAll('.ch'), { y: 80, opacity: 0, duration: 0.25, stagger: 0.02, ease: 'back.out(2)' }, EN - T0 + 0.08).fromTo(veu, { opacity: 0 }, { opacity: 1, duration: 0.2 }, EN - T0 - 0.1).to([veu, t1, t2], { opacity: 0, duration: 0.18 }, K(27) - T0 - 0.14).to([t1, t2], { scale: 0.7, duration: 0.2, ease: 'power2.in' }, K(27) - T0 - 0.16);
  const a1 = h(`<div class="abs t" style="left:0;top:470px;width:1080px;text-align:center;font-size:150px;text-shadow:0 0 50px #08090a,0 0 50px #08090a,0 0 30px #08090a">${chars('O lado')}</div>`), a2 = h(`<div class="abs t" style="left:0;top:1290px;width:1080px;text-align:center;font-size:150px;text-shadow:0 0 50px #08090a,0 0 50px #08090a,0 0 30px #08090a">${chars('do celular.')}</div>`); root.append(a1, a2); tl.from(a1.querySelectorAll('.ch'), { y: 60, opacity: 0, duration: 0.25, stagger: 0.02, ease: 'back.out(2)' }, K(28) - T0).from(a2.querySelectorAll('.ch'), { y: 60, opacity: 0, duration: 0.25, stagger: 0.015, ease: 'back.out(2)' }, K(28, 2.4) - T0);
  rapido(T0, T0 + 0.7); rapido(K(27) - 0.1, K(28) + 0.1); const G = (a, b, p) => a * (b / a) ** p;
  return (t, T) => {
    let z = G(1500, 168, 1 - (1 - ph(T, K(25), K(25, 2.4))) ** 4); z = G(z, 136, ph(T, K(25, 2), K(27))); z = G(z, 30.6, eio(ph(T, K(27) - 0.1, K(28) + 0.05))); z *= 1 + 0.03 * pulso(T, HIT, 6) - 0.02 * ph(T, HIT, K(29));
    const giro = lerp(-0.16, 0, ph(T, K(25), K(25, 3))) + 0.1 * Math.sin(ph(T, K(27), K(28)) * Math.PI), esc = ph(T, K(28) - 0.1, K(28, 0.6)), fr = (T / B) % 1, perto = T < K(27);
    mo.desenha(T, { z, giro, sobe: 30 * esc, meio: T < K(25, 1), aceso: T - HIT, apaga: esc * (T >= HIT ? 0.45 : 0.1), onda: (d) => (!esc && T > K(25, 1) ? clamp(1 - Math.abs(d - fr * (perto ? 9 : 26)) / (perto ? 1.1 : 3)) : 0) });
  };
});
