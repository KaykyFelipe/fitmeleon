# Funções do motor

Tudo vem de `../lib.js`. O `gsap` é global. O quadro tem `W × H`; `BATIDA` e `COMPASSO` estão em segundos.

## Cena
```js
scene('nome', inicio, fim, (root, tl) => {
  // monta os elementos em root e anima com tl (tempo local: 0 = inicio da cena)
  return (t, T) => { /* roda a cada quadro: t local, T do vídeo */ };
});
```
A cena que começa depois fica na frente. `enter(root, tl, x, y)` revela a cena com uma onda a partir de um ponto.

## Base
| Função | Para quê |
|---|---|
| `h('<div>…</div>')` | HTML ou SVG em elemento |
| `ic('run', 40, cor)` | Ícone Material Design (nomes em `assets/MaterialCommunityIcons.json`) |
| `chars('linha 1\nlinha 2')` | Quebra em letras; anime `.ch` com `stagger` |
| `ph(t, a, b)` | Progresso de 0 a 1 entre dois instantes |
| `eo`, `eio`, `back(p, força)` | Curvas: freia, acelera e freia, passa do ponto e volta |
| `lerp`, `clamp`, `mix(corA, corB, p)` | Interpolação de número e de cor |
| `rng(semente)` | Aleatório que se repete igual |
| `br(1234)` | Número em português: 1.234 |
| `blink(t, [1.5, 2.9])` | Abertura do olho, piscando nesses instantes |
| `rep(t, segundos)` | Vai e volta de 0 a 1, para movimento repetido |
| `id('x')` | Id único para gradiente e máscara de SVG |

| `evento('tecla', T)` | Registra um momento com som. `node eventos.js` lista e grava para a trilha |
| `rapido(de, ate)` | Pede desfoque completo nesse trecho do vídeo |

Luz, câmera, formas e textos com vida estão em `cinema.md`.

## Interface
| Função | Para quê |
|---|---|
| `phone(html, abaAtiva, cor)` | Celular com tela de 390 × 844. `abaAtiva = -1` esconde a barra |
| `at(x, y, escala, cx, cy)` | Ponto da tela do celular em posição do quadro |
| `tap(root, tl, x, y, t)` | Dedo que chega, aperta em `t` e solta uma onda |
| `wave(root, tl, cor, x, y, t, duração)` | Onda de cor dentro da cena |
| `folder({ w, hgt, color, tab, name, meta })` | Pasta. Abre girando `front` em `rotationX: -62` |

Para aproximar o celular: `tl.to(p, { scale: 2.3, y: … })`. O centro fica em `y + 434`; passe a mesma escala e o mesmo centro para `at` ao tocar.

Classes: `.head` (título no alto), `.t` (fonte de título), `.hand` (escrita à mão), `.num`, `.card`, `.sub`, `.abs`, `.fill`.

Em vídeo deitado o celular sai pequeno no centro. Mude `celular` em `video.config.js` e use o espaço ao lado para o texto.

## Marca Fitmeleon
| Função | Para quê |
|---|---|
| `C` | `green` Casa e ações, `blue` Corrida, `red` Crossfit, `purple` Academia, `orange` Dieta |
| `chameleon({ size, color, plates })` | Camaleão. `set({ color, x, y, open })` mexe olho e cor; `plates` põe as anilhas do logo |
| `figure(movimento, carga, músculo, cor, opções)` | Boneco do app. `set(0 a 1)`; movimentos em `gen/figure.js` |
| `bodyMap('front' ou 'back', altura)` | Corpo. `paint(músculo, cor, 0 a 1)` |
| `flame(tamanho)` | Chama da sequência (`.fo` por fora, `.fi` por dentro) |
| `TRACOS` | Caminhos do camaleão para pintar em canvas |
| `leafTile(tamanho, cor, virada)` | Folha do logo como escama |
| `boneco(n, movimento, músculo, fase, { x, y, s, cor, carga, eco })` | O boneco em neon, de `'../boneco.js'`. `eco: 1` faz o rastro colorido |
| `mosaico({ palavra, centro })` | Os 62 movimentos treinando juntos, de `'../mosaico.js'`. `desenha(T, { z, onda, aceso, apaga })`. Os quadrados escrevem qualquer palavra, com acento; até 6 letras em 1080 de largura (`z` perto de `W / (colunas + 2)`) |
| `geos()`, `envMap(rd)`, `medal(metal, cor, 1)` | Medalha 3D, de `'../medalha3d.js'`. Metais: `bronze`, `prata`, `ouro`, `platina`. Uso completo na cena `medalhas` do exemplo `fitmeleon-fisico` |

`gen/figure.js`, `gen/muscles.js` e `gen/catalogo.js` são cópias de `src/workouts/` do app em 22/12/2026. Se o app mudou, gere de novo com o `transpileModule` do TypeScript.

Os textos do app falam de perto e curto: "Seu treino tem cor", "mostra a sua", "Bora buscar". Space Grotesk nos títulos, Inter no resto, Caveat Brush para o que é escrito à mão.

## 3D
O `three` já vem instalado. O exemplo está em `scenes/s4.js`, cena `medalhas`: metal com luz de estúdio gerada em código, desenhado dentro do `tick` com `preserveDrawingBuffer: true`. Custa umas 4 vezes mais por quadro.
