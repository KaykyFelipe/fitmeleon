/**
 * Animações do site. Sem bibliotecas e sem cookies.
 * Sem JavaScript, ou com "reduzir movimento" ligado, a página continua inteira: cada cena vira um bloco parado.
 */
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const raiz = document.documentElement;

const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Quanto de um trecho já passou, de 0 a 1. */
const fase = (v, a, b) => limite((v - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);
const CORES = { casa: '#3ecb74', corrida: '#3d8bff', treino: '#a071ff', crossfit: '#ff5140', refeicao: '#ff9d2e', progresso: '#ffffff' };
const FUNDO = '#0b0c0d';
const mistura = (de, para, q) => `#${[1, 3, 5].map((i) => Math.round(parseInt(de.slice(i, i + 2), 16) * (1 - q) + parseInt(para.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join('')}`;

const NS = 'http://www.w3.org/2000/svg';
function desenho(tag, atributos, pai) {
  const e = document.createElementNS(NS, tag);
  for (const k in atributos) e.setAttribute(k, atributos[k]);
  pai?.append(e);
  return e;
}

/** Com animação, a página precisa de altura para o celular fixo caber. */
const pode = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 540px)');
const anima = pode.matches;
pode.addEventListener('change', () => location.reload());
if (anima) raiz.classList.add('anima');

/* ---------- Boneco: o mesmo desenho do app, calculado entre duas poses ---------- */
const { figureFrame, moveBox, MOVES } = await import('./boneco.js');
const LARGURA = { chest: 20, hip: 22, thigh: 13 };

function boneco(svg, cor) {
  const { move, parte, carga } = svg.dataset;
  const m = MOVES[move];
  const tinta = (q) => mistura(cor, FUNDO, q);
  const [perto, longe, braco, apoio] = [0.86, 0.62, 0.74, 0.45].map(tinta);
  const caixa = moveBox(move);
  svg.setAttribute('viewBox', `${caixa.x} ${caixa.y} ${caixa.width} ${caixa.height}`);
  const g = desenho('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  if (m.prop) desenho('path', { d: m.prop, stroke: apoio, 'stroke-width': 7 }, g);
  const linha = (stroke, w) => desenho('path', { stroke, 'stroke-width': w }, g);
  const partes = {};
  if (m.a.ft2) partes.leg2 = linha(longe, 11);
  partes.leg = linha(perto, 12);
  partes.torso = linha(perto, 20);
  partes.lit = linha('#ffffff', LARGURA[parte]);
  const cabeca = desenho('circle', { r: 11, fill: perto }, g);
  partes.upper = linha(longe, 11);
  partes.fore = linha(braco, 9);
  const peso = carga && desenho('g', {}, g);
  if (carga === 'bar') {
    desenho('circle', { r: 14, fill: '#fff', stroke: '#fff', 'stroke-width': 3 }, peso);
    desenho('circle', { r: 5, fill: perto }, peso);
  }
  if (carga === 'bell') {
    desenho('path', { d: 'M-7 8C-13 -8 13 -8 7 8', stroke: '#fff', 'stroke-width': 4.5 }, peso);
    desenho('circle', { cy: 15, r: 11, fill: '#fff' }, peso);
  }
  return (t) => {
    const q = figureFrame(m, t, parte);
    for (const k in partes) partes[k].setAttribute('d', q[k]);
    cabeca.setAttribute('cx', q.head[0]);
    cabeca.setAttribute('cy', q.head[1]);
    peso?.setAttribute('transform', `translate(${q.load[0]} ${q.load[1]})`);
  };
}

/** Quem come: sentado à mesa, leva o garfo da tigela à boca e mastiga. A cada garfada some um pedaço; tigela vazia, vem outra. */
function refeicao(svg) {
  const [corpo, longe, perto] = [0.86, 0.62, 0.74].map((q) => mistura(CORES.refeicao, FUNDO, q));
  const g = desenho('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  desenho('path', { d: 'M22 214H92M34 214V292M80 214V292M22 214V140', stroke: longe, 'stroke-width': 8 }, g);
  desenho('path', { d: 'M62 200L142 204L146 288H168', stroke: corpo, 'stroke-width': 19 }, g);
  desenho('path', { d: 'M62 196L80 116', stroke: corpo, 'stroke-width': 31 }, g);
  const rosto = desenho('path', { fill: corpo }, g);
  const pedacos = [['#3ecb74', 238, 176, 13], ['#ff5140', 262, 174, 12], ['#ffd9a0', 216, 182, 11], ['#3ecb74', 280, 183, 10], ['#2b1c0a', 250, 185, 12]].map(([fill, cx, cy, r]) => desenho('circle', { fill, cx, cy, r }, g));
  desenho('path', { d: 'M192 188H304C304 222 280 238 248 238S192 222 192 188Z', fill: '#fff' }, g);
  desenho('path', { d: 'M168 244H326M308 244V292', stroke: longe, 'stroke-width': 10 }, g);
  const garfo = desenho('g', {}, g);
  // Cabo na mão, em 0,0; os quatro dentes apontam para a direita.
  desenho('path', { d: 'M-24 0H42', stroke: '#fff', 'stroke-width': 7 }, garfo);
  desenho('path', { d: 'M38 0C50 0 48 -13 60 -13H63V13H60C48 13 50 0 38 0Z', fill: '#fff', stroke: '#fff', 'stroke-width': 3 }, garfo);
  desenho('path', { d: 'M62 -12.5H88M62 -4.2H90M62 4.2H90M62 12.5H88', stroke: '#fff', 'stroke-width': 4 }, garfo);
  const bocado = desenho('circle', { cx: 84, r: 11, stroke: 'none' }, garfo);
  const braco = desenho('path', { stroke: perto, 'stroke-width': 13 }, g);
  const OMBRO = [84, 126];
  const OSSO = 56;
  let antes = 0;
  let comidos = 0;
  let cheio = true;
  return (t) => {
    const subindo = t >= antes;
    antes = t;
    if (!subindo && cheio && t > 0.5) {
      cheio = false;
      comidos++;
    }
    if (subindo && !cheio && t < 0.5) {
      cheio = true;
      if (comidos === pedacos.length) comidos = 0;
    }
    const q = suave(t);
    // A mão faz um arco e o garfo gira: dentes para baixo na tigela, virados para a boca em cima.
    const mao = [216 - 22 * q + 22 * Math.sin(q * Math.PI), 112 - 10 * q - 16 * Math.sin(q * Math.PI)];
    const giro = 70 + 122 * q;
    garfo.setAttribute('transform', `translate(${mao[0]} ${mao[1]}) rotate(${giro})`);
    const [dx, dy] = [mao[0] - OMBRO[0], mao[1] - OMBRO[1]];
    const d = Math.hypot(dx, dy);
    const osso = Math.max(OSSO, d / 2 + 1);
    const h = Math.sqrt(osso ** 2 - (d / 2) ** 2);
    braco.setAttribute('d', `M${OMBRO}L${OMBRO[0] + dx / 2 - (dy / d) * h} ${OMBRO[1] + dy / 2 + (dx / d) * h}L${mao}`);
    bocado.setAttribute('opacity', cheio ? 1 : 0);
    bocado.setAttribute('fill', pedacos[(cheio ? comidos : comidos - 1) % pedacos.length].getAttribute('fill'));
    pedacos.forEach((e, i) => e.setAttribute('opacity', i < comidos + (cheio && t > 0.08 ? 1 : 0) ? 0 : 1));
    // Abre a boca quando o garfo chega; na descida, mastiga.
    const boca = cheio ? 30 * fase(t, 0.55, 0.92) : 9 * Math.abs(Math.sin(t * 13)) * fase(t, 0, 0.3);
    const [x, y, r] = [92, 74, 31];
    const ponta = (a) => `${x + r * Math.cos((a * Math.PI) / 180)} ${y + r * Math.sin((a * Math.PI) / 180)}`;
    rosto.setAttribute('d', `M${x + 7} ${y + 5}L${ponta(18 - boca)}A${r} ${r} 0 1 0 ${ponta(18 + boca + 0.1)}Z`);
  };
}

/** Quem corre: a passada inteira, com as duas pernas, os dois braços e a fase no ar. `ciclo` é contínuo: 1 são duas passadas. */
function corredorDaCena(svg) {
  const [perto, longe, braco, chao] = [0.86, 0.6, 0.72, 0.42].map((q) => mistura(CORES.corrida, FUNDO, q));
  svg.setAttribute('viewBox', '0 0 220 220');
  const g = desenho('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  const linha = (stroke, w, mais) => desenho('path', { stroke, 'stroke-width': w, ...mais }, g);
  const pista = linha(chao, 6, { d: 'M-30 205H250', 'stroke-dasharray': '46 24' });
  const vento = [[22, 74, 30], [4, 102, 38], [18, 130, 26]].map(([x, y, w]) => linha('#fff', 5, { d: `M${x} ${y}h${w}` }));
  const bracoLonge = linha(longe, 10);
  const pernaLonge = linha(longe, 13);
  const perna = linha(perto, 13);
  const tronco = linha(perto, 23);
  const coxa = linha('#fff', 14);
  const cabeca = desenho('circle', { r: 14, fill: perto }, g);
  const bracoPerto = linha(braco, 10);
  // Ângulos em graus a partir da vertical, positivos para a frente.
  const anda = ([x, y], graus, d) => [x + d * Math.sin((graus * Math.PI) / 180), y + d * Math.cos((graus * Math.PI) / 180)];
  const onda = (f) => Math.cos(f * 2 * Math.PI);
  const pernaEm = (quadril, f) => {
    const p = ((f % 1) + 1) % 1;
    const alta = 14 + 42 * onda(p);
    // O joelho dobra quando a perna volta para a frente e quase estica para empurrar o chão.
    const dobra = 16 + 98 * Math.exp(-(((p - 0.73) / 0.15) ** 2)) + 26 * Math.exp(-((Math.min(p, 1 - p) / 0.09) ** 2));
    const joelho = anda(quadril, alta, 40);
    const pe = anda(joelho, alta - dobra, 40);
    return [joelho, pe, anda(pe, alta - dobra + 82, 13)];
  };
  const bracoEm = (ombro, f) => {
    const alto = -8 - 46 * onda(f);
    const cotovelo = anda(ombro, alto, 28);
    return [cotovelo, anda(cotovelo, alto + 98, 27)];
  };
  const risco = (...pts) => `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
  return (_, ciclo = 0.02) => {
    const salto = 6 * Math.cos(4 * Math.PI * (ciclo - 0.1));
    const quadril = [104, 116 - salto];
    const ombro = [120, 66 - salto];
    const [joelho, pe, ponta] = pernaEm(quadril, ciclo);
    perna.setAttribute('d', risco(quadril, joelho, pe, ponta));
    coxa.setAttribute('d', risco(quadril, joelho));
    pernaLonge.setAttribute('d', risco(quadril, ...pernaEm(quadril, ciclo + 0.5)));
    tronco.setAttribute('d', risco(quadril, ombro));
    bracoPerto.setAttribute('d', risco(ombro, ...bracoEm(ombro, ciclo)));
    bracoLonge.setAttribute('d', risco(ombro, ...bracoEm(ombro, ciclo + 0.5)));
    cabeca.setAttribute('cx', 132);
    cabeca.setAttribute('cy', 37 - salto);
    pista.setAttribute('stroke-dashoffset', (ciclo * 210) % 70);
    vento.forEach((v, i) => {
      const q = (ciclo * 1.4 + i * 0.37) % 1;
      v.setAttribute('transform', `translate(${34 - q * 62} 0)`);
      v.setAttribute('opacity', (Math.sin(q * Math.PI) * 0.85).toFixed(2));
    });
  };
}

const cenas = $$('.palco .cena[data-cor]').map((cena) => {
  const figura = $('.boneco', cena);
  const corre = cena.dataset.cor === 'corrida';
  const mover = corre ? corredorDaCena(figura) : figura ? boneco(figura, CORES[cena.dataset.cor]) : refeicao($('.refeicao', cena));
  mover(figura ? 0.5 : 0.7);
  return { cena, mover, corre, conta: $('.conta b', cena), volta: 0, repeticoes: 0, dizer: $('.dizer', cena), lado: $('.lado', cena), raio: -1 };
});

/* ---------- Corpo: os músculos do app ---------- */
const { BODY, BODY_HEAD, BODY_REST } = await import('./corpo.js');
const musculos = {};
{
  const svg = $('#corpo');
  for (const [lado, x] of [['front', -26], ['back', 132]]) {
    const g = desenho('g', { transform: `translate(${x} 0)` }, svg);
    const dois = (d, atributos, pai = g) => {
      const par = desenho('g', atributos, pai);
      desenho('path', { d }, par);
      desenho('path', { d, transform: 'matrix(-1 0 0 1 200 0)' }, par);
      return par;
    };
    desenho('path', { d: BODY_HEAD, fill: '#1a1c1f' }, g);
    dois(BODY_REST, { fill: '#1a1c1f' });
    for (const [nome, d] of Object.entries(BODY[lado])) {
      dois(d, { fill: '#24272b' });
      (musculos[nome] ??= []).push(dois(d, { fill: CORES.treino, style: 'opacity:0;transition:opacity .45s' }));
    }
  }
}

/** O treino da tela: quatro séries de cada, com o músculo principal e os que ajudam. */
const TREINO = [
  { kg: 48, principal: 'back', ajudam: ['biceps'] },
  { kg: 42, principal: 'back', ajudam: ['biceps', 'lowerBack'] },
  { kg: 44, principal: 'back', ajudam: ['biceps'] },
  { kg: 16, principal: 'biceps', ajudam: ['forearms'] },
];
const REPS = [12, 10, 10, 8];
const PARADAS = [0, 2, 4, 8, 12, 16];
const telasVivo = $$('.vivo .tela');
let parada = -1;
function treinar(qual) {
  if (qual === parada) return;
  parada = qual;
  const feitas = PARADAS[qual];
  const soma = {};
  let carga = 0;
  for (let i = 0; i < feitas; i++) {
    const e = TREINO[i >> 2];
    carga += e.kg * REPS[i % 4];
    soma[e.principal] = (soma[e.principal] ?? 0) + 1;
    for (const m of e.ajudam) soma[m] = (soma[m] ?? 0) + 0.5;
  }
  for (const nome in musculos) for (const g of musculos[nome]) g.style.opacity = soma[nome] ? 0.35 + 0.65 * Math.min(1, soma[nome] / 12) : 0;
  $('#carga').textContent = carga.toLocaleString('pt-BR');
  $('#series').textContent = feitas;
  telasVivo.forEach((t, i) => t.classList.toggle('vale', i === qual));
}
treinar(anima ? 0 : 5);

/* ---------- Corrida: o percurso ---------- */
const METROS = 5340;
const SEGUNDOS = 1727.2;
const PONTA = 200 / METROS;
const rota = $('#percurso');
const largos = [[38, 0.07], [27, 0.12], [18, 0.2], [9, 1]];
const apagado = desenho('path', { fill: 'none', stroke: '#2b2f35', 'stroke-width': 9, 'stroke-linecap': 'round' }, rota);
const luz = largos.map(([w, o]) => desenho('path', { fill: 'none', stroke: CORES.corrida, 'stroke-width': w, 'stroke-opacity': o, 'stroke-linecap': 'round', pathLength: 1 }, rota));
luz.push(desenho('path', { fill: 'none', stroke: '#cfe2ff', 'stroke-width': 3, 'stroke-linecap': 'round', pathLength: 1 }, rota));
const marcas = [1, 2, 3, 4, 5].map((km) => {
  const g = desenho('g', {}, rota);
  desenho('circle', { r: 14, fill: FUNDO, stroke: CORES.corrida, 'stroke-width': 2.5 }, g);
  desenho('text', { y: 5 }, g).textContent = km;
  return g;
});
const lar = desenho('g', {}, rota);
desenho('circle', { r: 27, fill: '#fff' }, lar);
desenho('path', { d: 'M0 -13L13 -2.5V13H4.5V3H-4.5V13H-13V-2.5Z', fill: FUNDO }, lar);
const cortes = [0, 1].map(() => {
  const t = desenho('text', { opacity: 0 }, rota);
  t.style.fill = '#a4a9ae';
  return t;
});
const corredor = desenho('g', {}, rota);
desenho('circle', { r: 27, fill: CORES.corrida, 'fill-opacity': 0.3 }, corredor);
desenho('circle', { r: 13, fill: '#fff' }, corredor);
desenho('circle', { r: 7.5, fill: CORES.corrida }, corredor);

let pontos = [];
let soma = [0];
/** Uma volta inventada, do tamanho da tela, que sai de casa e volta. */
function tracar() {
  const { width: w, height: h } = rota.getBoundingClientRect();
  if (!w) return;
  const estreito = w <= 760;
  rota.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const N = 480;
  const folga = estreito ? 0.3 : 0.17;
  const bruto = Array.from({ length: N + 1 }, (_, i) => {
    const a = 0.95 + folga + (i / N) * (2 * Math.PI - 2 * folga);
    const r = 1 + 0.07 * Math.sin(a * 2 + 1.1) + 0.06 * Math.sin(a * 3 + 0.4) + 0.028 * Math.sin(a * 7);
    // Quase um retângulo arredondado: sobra lugar para o texto no meio.
    const forma = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
    return [forma(Math.cos(a)) * r, forma(Math.sin(a)) * r];
  });
  const [xs, ys] = [0, 1].map((k) => bruto.map((p) => p[k]));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const quadro = estreito ? [40, 112, w - 40, anima ? h * 0.5 : h - 100] : [w * 0.06 + 20, 128, w * 0.94 - 20, h - 62];
  pontos = bruto.map(([x, y]) => [quadro[0] + ((x - x0) / (x1 - x0)) * (quadro[2] - quadro[0]), quadro[1] + ((y - y0) / (y1 - y0)) * (quadro[3] - quadro[1])]);
  soma = [0];
  for (let i = 1; i <= N; i++) soma.push(soma[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
  const d = pontos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  for (const p of [apagado, ...luz]) p.setAttribute('d', d);
  marcas.forEach((g, i) => (g.lugar = em(((i + 1) * 1000) / METROS)));
  const [a, b] = [pontos[0], pontos[N]];
  lar.setAttribute('transform', `translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) scale(${estreito ? 0.7 : 1})`);
  cortes.forEach((t, i) => {
    const [x, y] = estreito ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6] : em(i ? 1 - PONTA * 0.6 : PONTA * 0.6);
    t.textContent = estreito ? '200 m de cada lado' : '200 m';
    t.style.display = estreito && i ? 'none' : '';
    t.setAttribute('x', limite(x, 80, w - 80));
    t.setAttribute('y', y + 38);
  });
}
function em(q) {
  const alvo = q * soma[soma.length - 1];
  let i = soma.findIndex((s) => s >= alvo);
  if (i < 1) i = 1;
  const k = (alvo - soma[i - 1]) / (soma[i] - soma[i - 1] || 1);
  return [0, 1].map((e) => pontos[i - 1][e] + (pontos[i][e] - pontos[i - 1][e]) * k);
}
const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const falas = $$('.rota .fala');
function correr(p) {
  if (!pontos.length) return;
  const feito = suave(fase(p, 0.03, 0.55));
  const corte = suave(fase(p, 0.66, 0.8));
  const de = corte * PONTA;
  const ate = feito - corte * PONTA;
  for (const l of luz) {
    l.style.display = ate - de > 0.001 ? '' : 'none';
    l.setAttribute('stroke-dasharray', `${Math.max(0, ate - de)} 2`);
    l.setAttribute('stroke-dashoffset', -de);
  }
  marcas.forEach((g, i) => {
    const chegou = suave(fase(feito, ((i + 1) * 1000) / METROS - 0.004, ((i + 1) * 1000) / METROS + 0.02));
    g.setAttribute('transform', `translate(${g.lugar[0]} ${g.lugar[1]}) scale(${chegou})`);
  });
  const [x, y] = em(feito);
  corredor.setAttribute('transform', `translate(${x} ${y})`);
  corredor.setAttribute('opacity', 1 - fase(p, 0.56, 0.62));
  for (const t of cortes) t.setAttribute('opacity', corte);
  $('#km').textContent = ((feito * METROS) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  $('#tempo').textContent = relogio(feito * SEGUNDOS);
  if (anima) {
    const troca = fase(p, 0.6, 0.7);
    falas[0].style.opacity = 1 - fase(troca, 0, 0.45);
    falas[1].style.opacity = fase(troca, 0.55, 1);
    falas[0].style.transform = `translateY(${-24 * troca}px)`;
    falas[1].style.transform = `translateY(${24 * (1 - troca)}px)`;
  }
}

/* ---------- Palco: um celular só, e um círculo de cor que sai dele e toma a página ---------- */
let ator, telas, vidro, chamada, placa, lugar;
function montarPalco() {
  const fixa = $('.palco .fixa');
  ator = $('.abertura .fone');
  vidro = $('.vidro', ator);
  chamada = $('.chamada');
  placa = $('.abertura .placa');
  ator.classList.add('ator');
  const hora = $('.hora', vidro);
  telas = cenas.map(({ cena }) => {
    const t = $('.tela', cena);
    hora.before(t);
    return t;
  });
  fixa.append(ator);
}
function medirPalco() {
  ator.style.transform = 'none';
  ator.style.top = '';
  const f = $('.palco .fixa').getBoundingClientRect();
  const estreito = f.width <= 760;
  // No celular, ele fica embaixo do texto mais comprido e passa um pouco do pé da tela.
  if (estreito) ator.style.top = `${Math.max(...cenas.map((c) => c.dizer.offsetTop + c.dizer.offsetHeight + 18), f.height * 1.09 - ator.offsetHeight)}px`;
  const v = vidro.getBoundingClientRect();
  const a = ator.getBoundingClientRect();
  lugar = {
    x: v.left - f.left, y: v.top - f.top, w: v.width, h: v.height, raio: Math.hypot(f.width, f.height),
    // Na abertura, o celular espera embaixo, com o rosto em neon espiando por trás.
    dx: estreito ? 0 : f.width * 0.243, dy: f.height * (estreito ? 0.79 : 0.55) - (a.top - f.top), giro: estreito ? 0 : -5,
  };
  for (const c of cenas) c.raio = -1;
}
let cenaAtual = -1;
function encenar(p) {
  const { x, y, w, h, raio, dx, dy, giro } = lugar;
  const m = 1 - suave(fase(p, 0.04, 0.56));
  ator.style.transform = `translate(${dx * m}px, ${dy * m}px) rotate(${giro * m}deg)`;
  const sai = fase(p, 0.06, 0.4);
  chamada.style.opacity = 1 - sai;
  chamada.style.transform = `translateY(${-70 * sai}px)`;
  chamada.style.visibility = sai === 1 ? 'hidden' : '';
  placa.style.opacity = 1 - fase(p, 0.2, 0.52);
  cenaAtual = -1;
  cenas.forEach((c, i) => {
    const q = fase(p, i + 0.56, i + 1.06);
    if (q > 0.5) cenaAtual = i;
    const r = Math.round(q * q * raio * 1.12);
    const [ox, oy] = (c.cena.dataset.origem ?? '0.325 0.94').split(' ').map(Number);
    if (r !== c.raio) {
      c.raio = r;
      c.cena.style.clipPath = q === 1 ? 'none' : `circle(${r}px at ${x + ox * w}px ${y + oy * h}px)`;
      telas[i].style.clipPath = q === 1 ? 'none' : `circle(${r}px at ${ox * w}px ${oy * h}px)`;
    }
    const chega = 1 - suave(fase(p, i + 0.62, i + 1.16));
    c.dizer.style.transform = `translateY(${chega * 70}px)`;
    c.lado.style.transform = `translateY(${chega * 120}px)`;
  });
}

/* ---------- Relógio da página ---------- */
const palco = $('.palco');
const vivo = $('.vivo');
const trecho = $('.rota');
const leque = $('.leque');
const secoes = $$('main > section');
/** Quanto de uma seção de tela fixa já rolou, de 0 a 1. */
const rolado = (s) => {
  const b = s.getBoundingClientRect();
  return limite(-b.top / (b.height - innerHeight));
};
const perto = (s) => {
  const b = s.getBoundingClientRect();
  return b.bottom > -80 && b.top < innerHeight + 80;
};
const passo = new Map();
let antes = 0;
let ultimaRolagem = scrollY;
let pedido = 0;

function quadro(agora) {
  pedido = 0;
  const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
  antes = agora;
  const andou = Math.abs(scrollY - ultimaRolagem);
  ultimaRolagem = scrollY;
  let segue = false;
  /** Persegue a rolagem com uma folga curta, para a roda do mouse não andar aos trancos. */
  const seguir = (s, fazer) => {
    if (!perto(s)) return;
    const alvo = rolado(s);
    const de = passo.get(s) ?? alvo;
    const novo = Math.abs(alvo - de) < 0.0004 ? alvo : de + (alvo - de) * (1 - Math.exp(-dt * 11));
    passo.set(s, novo);
    if (novo !== alvo) segue = true;
    fazer(novo);
  };

  if (anima) {
    seguir(palco, (p) => encenar(p * 6));
    if (perto(palco)) {
      segue = true;
      const c = cenas[cenaAtual];
      if (c) {
        // A rolagem faz a repetição; parada, a página respira devagar.
        // Correr tem outro ritmo: a passada não para, e a rolagem acelera.
        c.volta += c.corre ? Math.min(0.05, andou / 900) + dt * 1.25 : Math.min(0.12, andou / 420) + dt * 0.28;
        c.mover((1 - Math.cos(c.volta * 2 * Math.PI)) / 2, c.volta);
        const feitas = Math.floor(c.volta * (c.corre ? 2 : 1));
        if (feitas !== c.repeticoes) c.conta.textContent = c.repeticoes = feitas;
      }
    }
    seguir(vivo, (p) => treinar(Math.min(5, Math.floor(fase(p, 0.04, 0.92) * 6))));
    seguir(trecho, correr);
    if (perto(leque)) {
      const b = leque.getBoundingClientRect();
      leque.style.setProperty('--abre', suave(fase(innerHeight - b.top, innerHeight * 0.15, innerHeight * 0.85)).toFixed(3));
    }
  }
  topo();
  if (segue) pedir();
}
const pedir = () => (pedido ||= requestAnimationFrame(quadro));

let corAtual = '';
function topo() {
  const meio = secoes.find((s) => s.getBoundingClientRect().bottom > innerHeight * 0.4) ?? secoes.at(-1);
  const naCena = anima && meio === palco && cenaAtual >= 0;
  const cor = naCena ? cenas[cenaAtual].cena.dataset.cor : (meio.dataset.cor ?? 'casa');
  raiz.classList.toggle('no-claro', naCena && palco.getBoundingClientRect().bottom > 60);
  if (cor !== corAtual) raiz.style.setProperty('--acento', CORES[(corAtual = cor)]);
}

/* ---------- Novo post ---------- */
{
  const secao = $('.post');
  const lavagem = $('.lavagem', secao);
  const botoes = $$('.bolas button', secao);
  const fotos = Object.fromEntries($$('.tela', secao).map((t) => [t.getAttribute('src').match(/post-(\w+)/)[1], t]));
  /** Onde fica cada bola na tela do celular. */
  const NO_CELULAR = { refeicao: 0.318, treino: 0.439, corrida: 0.559, crossfit: 0.68, casa: 0.803, progresso: 0.923 };
  let atual = secao.dataset.cor;
  const escolher = (cor) => {
    if (cor === atual) return;
    atual = cor;
    const botao = botoes.find((b) => b.dataset.cor === cor);
    for (const b of botoes) b.setAttribute('aria-pressed', b === botao);
    const foto = fotos[cor];
    foto.parentNode.insertBefore(foto, $('.hora', foto.parentNode));
    foto.style.visibility = 'visible';
    foto.style.clipPath = 'none';
    if (!anima) {
      secao.dataset.cor = cor;
      return;
    }
    const s = secao.getBoundingClientRect();
    const b = $('svg', botao).getBoundingClientRect();
    const lugar = `${b.left + b.width / 2 - s.left}px ${b.top + b.height / 2 - s.top}px`;
    lavagem.dataset.cor = cor;
    const tempo = { duration: 620, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards' };
    const onda = lavagem.animate([{ clipPath: `circle(0% at ${lugar})` }, { clipPath: `circle(130% at ${lugar})` }], tempo);
    const dentro = `${NO_CELULAR[cor] * 100}% 94.5%`;
    foto.animate([{ clipPath: `circle(0% at ${dentro})` }, { clipPath: `circle(150% at ${dentro})` }], { ...tempo, fill: 'none' });
    onda.finished.then(() => {
      if (atual === cor) secao.dataset.cor = cor;
      onda.cancel();
      pedir();
    }, () => {});
  };
  let parou = !anima;
  for (const b of botoes) {
    b.addEventListener('click', () => {
      parou = true;
      escolher(b.dataset.cor);
    });
  }
  // Enquanto ninguém toca, as cores passam sozinhas.
  let passando = 0;
  const proxima = () => {
    if (parou) clearInterval(passando);
    else escolher(botoes[(botoes.findIndex((b) => b.dataset.cor === atual) + 1) % botoes.length].dataset.cor);
  };
  new IntersectionObserver(([e]) => {
    clearInterval(passando);
    if (e.isIntersecting && !parou) passando = setInterval(proxima, 2600);
  }, { threshold: 0.45 }).observe(secao);
  secao.addEventListener('focusin', () => (parou = true));
}

/* ---------- Curtir: a língua vai, pega a cor e ela corre da cabeça ao rabo ---------- */
{
  const botao = $('#gostei');
  const caixa = $('#pintura rect');
  const [lingua, isca, bicho] = ['.lingua', '.isca', '.bicho'].map((s) => $(s, botao));
  const gotas = $$('.gotas circle', botao);
  let gostou = false;
  let correndo = 0;
  const pintar = (q) => caixa.setAttribute('width', (q * 25).toFixed(2));
  const tocar = (ligar) => {
    gostou = ligar;
    botao.setAttribute('aria-pressed', gostou);
    $('#curtidas').textContent = gostou ? 42 : 41;
    $('#convite').textContent = gostou ? 'Toque de novo para tirar.' : 'Toque no camaleão.';
    const este = ++correndo;
    if (!anima || !gostou) {
      pintar(gostou ? 1 : 0);
      isca.style.opacity = gostou ? 0 : 1;
      return;
    }
    const IDA = 170;
    lingua.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0, offset: 0.5 }, { strokeDashoffset: 1 }], { duration: IDA * 2, easing: 'ease-in-out' });
    isca.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.5 }, { transform: 'translate(13px, 3.4px) scale(.5)', opacity: 1 }], { duration: IDA * 2, easing: 'ease-in-out' });
    isca.style.opacity = 0;
    bicho.animate([
      { transform: 'none' }, { transform: 'scale(1.03, .92)', offset: 0.34 }, { transform: 'translateY(-4px) scale(.96, 1.08)', offset: 0.56 }, { transform: 'scale(1.03, .96)', offset: 0.78 }, { transform: 'none' },
    ], { duration: 900, easing: 'ease-out' });
    gotas.forEach((g, i) => {
      const a = -Math.PI * (0.1 + (i / 4) * 0.8);
      g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * 14}px, ${Math.sin(a) * 11}px) scale(.4)`, opacity: 0 }], { duration: 620, delay: IDA * 2 + 60, easing: 'ease-out' });
    });
    const inicio = performance.now() + IDA * 2;
    const passar = (t) => {
      if (este !== correndo) return;
      const q = fase(t, inicio, inicio + 460);
      pintar(1 - (1 - q) ** 2);
      if (q < 1) requestAnimationFrame(passar);
    };
    requestAnimationFrame(passar);
  };
  let tocado = false;
  botao.addEventListener('click', () => {
    tocado = true;
    tocar(!gostou);
  });
  if (anima) {
    const olheiro = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olheiro.disconnect();
      setTimeout(() => !tocado && tocar(true), 500);
    }, { threshold: 0.7 });
    olheiro.observe(botao);
  }
}

/* ---------- O olho fecha ao chegar nos dados do corpo; a placa do fim liga ao aparecer ---------- */
for (const [alvo, classe, dono, espera] of [['.papel h2', 'dormiu', '.privacidade', 900], ['.final .placa', 'ligou', '.final', 0]]) {
  const olheiro = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    olheiro.disconnect();
    setTimeout(() => $(dono).classList.add(classe), espera);
  }, { threshold: 0.6 });
  olheiro.observe($(alvo));
}

/* ---------- Partida ---------- */
function medir() {
  tracar();
  if (anima) medirPalco();
  else correr(1);
  pedir();
}
if (anima) montarPalco();
medir();
addEventListener('resize', medir);
addEventListener('scroll', pedir, { passive: true });
document.fonts?.ready.then(medir);
