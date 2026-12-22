# Peças de cinema

Tudo vem de `../lib.js`. `t` é o tempo da cena, `T` o do vídeo.

## A música dentro da imagem
`SOM` lê o `mapa.json` da trilha. Sem o arquivo, usa o `bpm` da configuração.

| Função | Devolve |
|---|---|
| `SOM.bumbo(T)` | 1 no bumbo, caindo até 0 |
| `SOM.batida(T, cai)` | O mesmo a cada batida |
| `SOM.grave(T)`, `medio`, `agudo` | Energia da faixa, de 0 a 1 |
| `SOM.marca('queda')` | Segundo em que a trilha marcou o momento |

## Luz
| Função | Para quê |
|---|---|
| `liquido({ semente, vel })` | Fundo de luz que escorre. Ponha `l.el` na cena e chame `l.desenha(T, tons(cor))` |
| `tons(cor)` | Quatro tons da cor, mudando o matiz com a claridade |
| `letreiro({ pinta, chao })` | Letras acesas, raios no ar, brilho e reflexo. `pinta(ctx, T)` desenha as letras; cada uma ilumina com a própria cor. `desenha(T, { luz, raio, foco, nucleo, agua, linha })`. `nucleo` 1 deixa o miolo branco, 0 deixa na cor |
| `brasas({ n, cor, sobe })` | Pontos de luz que sobem. `jorro` faz explosão a partir de `de`; `anel` vira bolha |

## Neon
Importe de `'../neon.js'`. Um tubo só pode atravessar o vídeo: linha, batimento, letra, contorno do celular, corpo, percurso.
```js
const n = neon({ chao: 1470 }); root.append(parede(), n.el);          // chao: 0 sem reflexo
return (t, T) => { n.limpa(); n.texto('FÍSICO', 540, 1330, 300, { cor: C.green, luz: falha(T, K(4, 1.6)) }); n.fecha({ T }); };
```
| Função | Para quê |
|---|---|
| `K(4, 1.6)` | Segundo do compasso 4, batida 1,6. O mesmo `compasso` da trilha |
| `n.tubo(d, { cor, lw, luz, m, L, p, de })` | Traça um caminho SVG. `luz: 0` deixa só o vidro apagado. `m` é a matriz `[a,b,c,d,e,f]`. Com `L` (de `comprimento(d)`), `p` e `de` desenham só um pedaço |
| `n.texto(s, x, y, tam, { cor, lw, luz, sx, sy, cheio })` | Palavra em contorno de tubo; `cheio: 1` preenche |
| `n.luz(f)` | Só o brilho no ar |
| `n.fecha({ T, longe, perto })` | Termina o quadro. Na pancada, suba `longe` com `pulso(T, instante)` |
| `falha(T, em)` | Liga falhando, como letreiro velho |
| `sol(d)` · `grade(n, T, cor, y0)` | Sol com frestas e chão de linhas dos anos 80 |
| `placaImg(img, largura)` | Logotipo em PNG claro como tubo, com várias cores |

## Percurso em 3D
De `'../percurso.js'`: `percurso(pontos)` faz a curva; `chao3d(n, { alvo, giro, inc, dist })` é a câmera, com `reta`, `caminho(p, de, ate)` e `ponto(x, z)`. Comece com `inc: 0.62` seguindo quem corre e suba até `1.42`, a vista de cima. `p.plano({ x, y, escala })` devolve o mesmo traço para o mapa pequeno da tela.

## Formas e câmera
| Função | Para quê |
|---|---|
| `forma(root, { x, y, w, h, r, cor })` | Retângulo que vira outro: tela, botão, linha, cartão. `f.vai(tl, { w: 620, h: 10 }, t, d)`. Conteúdo dentro de `f.el` é recortado |
| `iris(tl, el, x, y, t, d)` | Revela por um círculo de borda macia. `fecha: true` faz o contrário |
| `camera(root)` | Mundo maior que o quadro. Ponha tudo em `cam.el`, mova `cam.s` (`x, y, z, giro`) e chame `cam.desenha(t)`. `cam.pancada(t, força)` treme |

## Texto
| Função | Para quê |
|---|---|
| `rolo([['Segunda', 0], ['Terça', .46]])` | Uma frase empurra a outra, com desfoque |
| `digitado('texto', { de, cps })` | Digitação com cursor. `teclas` traz os tempos para o som |
| `hodometro(casas, tamanho)` | Número que roda |
| `roda('texto · ', raio, tamanho)` | Texto em círculo; gire com `el.style.rotate` |
| `barras('TEXTO')` | Letras como equalizador: `desenha(i => altura)` |

## Desfoque
O render mede quanto cada elemento anda enquanto o obturador fica aberto e tira de 1 a `desfoque` fotos. Onde a medição não enxerga, use `rapido(de, ate)` em tempo do vídeo. Com 8, movimentos muito rápidos deixam rastro em degraus: use 16 na versão final. `obturador: 270` borra mais.

## Emendar cenas
A cena seguinte precisa começar com o mesmo desenho, no mesmo lugar e tamanho. Exporte as coordenadas de um arquivo para o outro (`export const PX = …`) e confira com dois quadros vizinhos: `node folha.js e.png 5.52 5.55`.
