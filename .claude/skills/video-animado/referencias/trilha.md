# Trilha e efeitos do vídeo de 1 minuto

Para vídeos novos, prefira o estúdio da skill `remix-musica` (`from estudio import *`), que faz tudo daqui e mais: música da pessoa, estilos de bateria, 808, silêncio, mapa para o vídeo. Esta página documenta `som.py`, a base dele, usada no exemplo `fitmeleon-app`.

`trilha.py` importa `som.py` e grava `trilha.wav`. Volume de instrumento entre 0 e 1. A partitura completa do Fitmeleon está em `exemplos/fitmeleon-app/trilha.py`.

## Partitura
```python
from som import *
iniciar(dur=30, bpm=120, bar0=0)      # bar0: compasso em que os acordes começam
groove(0, 1, mel=False)               # compasso, intensidade 1 a 3
groove(1, 2)                          # com melodia
groove(2, 3, beats=2)                 # só meio compasso
K(6.0)                                # bumbo solto
S.mus.add(pad([57,60,64], 2), 6, .4)  # acorde longo
F(whoosh(), 5.95, .5, -.3)            # efeito, tempo, volume, lado
F(bell(84), 6.5, .4, 0, .5)           # último número: eco
finalizar('trilha.wav', silencio=(27.6, 28.9))
```
Compasso `n` começa em `n × 4 × 60 / bpm` segundos.

## Instrumentos e efeitos
- **Tom (nota MIDI):** `marimba`, `bell`, `bass`, `conga`, `pad([notas], duração)`, `stab([notas])`.
- **Ritmo:** `kick`, `clap`, `hat`.
- **Troca de cena:** `whoosh(d)`, `riser(d)` antes do corte, `impact()` no corte, `sweep(d, de, ate)`.
- **Toque e interface:** `click`, `pop(frequência)`, `paper`, `scratch(d)` para lápis.
- **Matéria:** `clank` metal, `splat` tinta, `crunch` mordida, `boing`, `bubble(d)`, `fire(d)`.

## Clima
Mude `bpm`, `acordes` e o instrumento da melodia, para os vídeos não soarem todos iguais:
| Clima | BPM | Acordes (MIDI) |
|---|---|---|
| Tropical, padrão | 120 | Lá menor, Fá, Dó, Sol |
| Calmo | 90 | `([53,57,60,64],29) ([55,59,62,65],31) ([52,55,59,62],28) ([57,60,64,67],33)` |
| Tenso | 140 | `([57,60,64],33) ([57,60,64],33) ([53,57,60],29) ([52,56,59],28)` |

Outro solista: `iniciar(..., lead=lambda n, d=.7: bell(n, 1.0, .8))`.

## Regras
- Anote os tempos direto das cenas: início da cena + tempo local do evento.
- Todo toque tem som, todo impacto visual tem impacto sonoro, e o resto fica quieto.
- `whoosh` começa uns 0,05 s antes da onda na tela.
- `finalizar` mostra o equilíbrio. Referência do vídeo aprovado: graves -18, médios-graves -19, médios -18, agudos -28 dB. Grave muito acima dos médios some no alto-falante do celular.

## Narração e música pronta
- `fim = voz('fala.mp3', 2.0)` põe a voz aos 2 s, abaixa a música e devolve quando ela termina. Ajuste as cenas à fala, não o contrário.
- Voz gerada custa créditos: informe o preço e espere o sim.
- Música da pessoa: `F(arquivo('musica.mp3'), 0, .5)`, só se ela tiver os direitos.
