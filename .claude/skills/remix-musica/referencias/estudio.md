# Funções do estúdio

`from estudio import *`. Som é estéreo, vetor `(2, amostras)` a 48 kHz. Efeito recebe e devolve som, então encadeia: `nivela(filtro(m.corta('voz', 24), 500), -18)`.

## Sessão e tempo
| Função | Para quê |
|---|---|
| `sessao(dur, bpm)` | Sempre primeiro |
| `compasso(8, 2)` | Segundo em que cai a batida 2 (de 0 a 3) do compasso 8 |
| `toca(som, 8, batida, vol=1, lado=0, eco=0)` | Põe um trecho no compasso, no canal da música |
| `poe(som, segundos, vol, lado, em='efeitos', eco=0)` | Põe em qualquer instante. Canais: `musica`, `bateria`, `graves`, `efeitos` |
| `marca('queda', 8)` | Avisa o vídeo: vai para `mapa.json` |
| `corte(7, 3, 1)` | Silêncio a partir da batida 3 do compasso 7, por 1 batida. Cala tudo menos `efeitos` |

## A música da pessoa
| Função | Para quê |
|---|---|
| `m = Musica('musica.mp3')` | Lê `analise.json` e `instrumentos/` |
| `m.corta('voz', 24, 4)` | 4 compassos a partir do 24 da original, encaixados batida a batida no andamento do remix |
| `m.corta('resto+baixo', 24, 1, tom=2)` | Soma partes e sobe 2 semitons. Partes: `voz`, `bateria`, `baixo`, `resto`, `tudo` |
| `m.corta('voz', 24, batida=2, batidas=3)` | Recorte menor que um compasso |
| `m.corta('voz', 24, 2, fator=2)` | Cada batida da original ocupa duas do remix (92 cantado sobre 174) |

O encaixe foi medido com cliques: erro de até 3 ms, inclusive em gravação sem metrônomo.

## Efeitos
`nivela(x, -16)` volume conhecido · `filtro(x, 400, 8000)` abafado que abre · `filtro(x, 300, 6000, tipo='agudo')` grave que some · `radio(x)` · `fita(x, .8)` toca-discos parando · `fita_liga(x)` · `gagueira(x, (1, .5, .5, .25, .25, .25, .25))` repete o começo cada vez mais rápido · `picota(x, 'x.xx.x.x')` · `ao_contrario(x)` · `suga(x, .5)` puxa para dentro da entrada, posto antes dela · `sala(x, 1.8, .4)` · `eco(x, .75)` · `largo(x)` · `sujo(x)` · `some(x, entra, sai)`.

## Bateria, baixo e acordes
| Função | Para quê |
|---|---|
| `ritmo('funk', 8, 4, nivel=3)` | Bateria por 4 compassos. Estilos: `house`, `big room`, `funk`, `funk 150`, `pista` (reforço reto para pôr por cima da música inteira), `trap`, `hip hop`, `drum and bass`, `reggaeton`, `samba-reggae`, `rock eletrônico`. Nível 1 só bumbo, 2 com caixa, 3 completo |
| `grave808([33, 29, 36, 31], 8)` | Uma nota por compasso (MIDI; 33 é Lá). `desenho='x..x..x...x.....'` muda o ritmo |
| `supersaw([57, 60, 64, 69], .3)` | Acorde largo de festival |
| `rufo(7)` · `subida(6, 1.75)` | Tensão até a queda. Pare a subida onde começa o silêncio |
| `queda(8)` | Pancada, prato, grave e marca |

## Sons soltos
`caixa` `prato` `aberto` `b808(nota, dur, desliza)` `coracao` `bipe` `tecla` `desce` e os de `som.py`: `whoosh` `click` `pop` `clank` `impact` `splat` `crunch` `boing` `paper` `scratch` `riser` `bubble` `fire` `marimba` `bell` `conga` `pad`.

Um ruído só em 0 s não existe para quem ouve: comece `whoosh` uns 0,24 s antes da troca, para o auge cair nela.

## Fechar
`fechar('trilha.wav', alvo=-13, perfil='clube', bombeia=.62, vol=dict(musica=.9))` mistura, abaixa a música a cada bumbo, aproxima o equilíbrio de frequências de remixes de propaganda, segura os picos e grava o mapa. `perfil='leve'` para trilha calma, `None` para não corrigir. Correção perto de 5 dB em alguma faixa é sinal de que um volume no arranjo está errado: ajuste lá.

## Sons da tela
As cenas chamam `evento('tecla', T)`. Rode `node eventos.js` e leia na trilha:
```python
for e in json.load(open('eventos.json')):
    if e['nome'] == 'tecla': poe(tecla(), e['t'], .8, .15)
```
