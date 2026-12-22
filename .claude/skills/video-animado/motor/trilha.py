# Trilha do ponto de partida: 6 s a 120 BPM. Troque pela partitura do seu vídeo.
from estudio import *
sessao(dur=6, bpm=120)
ritmo('house', 0, 2, nivel=3); grave808([33, 29], 0)              # um ritmo por compasso, nunca dois no mesmo
for c, ns in enumerate(([57, 60, 64, 69], [57, 60, 65, 69])):
    for b in (0, 1.5, 3): poe(supersaw([n + 12 for n in ns], .2), compasso(c, b), .5, em='musica')
poe(whoosh(.4), compasso(1) - .26, .6); marca('troca', 1)         # troca de cena em 2 s
poe(click(), compasso(2), .9); queda(2); poe(sala(supersaw([57, 64, 69, 72], .8), 2, .5), compasso(2), .6, em='musica')
fechar('trilha.wav')
