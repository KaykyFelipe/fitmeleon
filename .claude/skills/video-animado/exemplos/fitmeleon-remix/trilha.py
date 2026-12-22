# Remix de 20 s a 130 BPM em ritmo de funk. A "música da pessoa" aqui é a trilha do primeiro vídeo do Fitmeleon (120 BPM).
#   .venv/bin/python analisar.py musica.m4a && .venv/bin/python separar.py musica.m4a && .venv/bin/python trilha.py
from estudio import *
sessao(dur=20, bpm=130); m = Musica('musica.m4a'); T = compasso
# 0: a música abafada, como se viesse do outro lado da parede
toca(nivela(filtro(m.corta('tudo', 7, 1), 520), -17), 0)
for b in range(4): poe(click(), T(0, b), .35)
# 1: o toca-discos para. Dois batimentos. Silêncio.
toca(nivela(fita(filtro(m.corta('tudo', 8, 1, batidas=2), 520), .8), -17), 1)
poe(coracao(), T(1, 2), .9); poe(coracao(), T(1, 3), .7); corte(1, 2, 2)
# 2 a 5: queda. A melodia volta aberta, com tamborzão e 808
mel = m.corta('resto', 7, 4); poe(suga(mel, .42), T(2) - .42, .9); queda(2)
toca(nivela(mel, -17), 2); toca(nivela(picota(filtro(m.corta('resto', 7, 4, 12), 900, tipo='agudo'), 'x.xx.x.x'), -27), 2, lado=.3, eco=.25)
ritmo('funk', 2, 4); grave808([33, 29, 36, 31], 2)
for c, ns in zip(range(2, 6), ([57, 60, 64, 69], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67])):
    for b in (0, 1.5, 3): poe(supersaw([n + 12 for n in ns], .16), T(c, b), .22, em='musica')
for i in range(6): t = T(3, i * 2); poe(whoosh(.36), t - .24, .55, (-1) ** i * .5); marca('troca', 3, i * 2)   # uma troca de objeto a cada 2 batidas
poe(scratch(.6), T(3, .2), .2); poe(clank(), T(3, 2), .45); poe(boing(150), T(4, 0), .5); poe(boing(190), T(4, 1), .4); poe(splat(), T(4, 2), .7); poe(pop(700), T(5, 0), .5); poe(pop(900), T(5, 2), .5)
# 6: quebra. Só a melodia ao longe, papel e lápis
toca(nivela(sala(filtro(m.corta('resto', 11, 1), 500, 1500), 1.8, .5), -21), 6); poe(desce(1.1), T(6), .5); poe(paper(), T(6, .5), .8); poe(paper(), T(6, .75), .6); poe(b808(33, 1.4), T(6), .35, em='graves')
if os.path.exists('eventos.json'):
    for e in json.load(open('eventos.json')):
        if e['nome'] == 'tecla': poe(tecla(), e['t'], .8, .15)
# 7: subida. O trecho gagueja cada vez mais rápido e tudo some na última batida
gag = gagueira(m.corta('resto', 11, 1), (1, .5, .5, .25, .25, .25, .25)); toca(nivela(filtro(gag, 300, 6000, tipo='agudo', curva=1.6), -19), 7); rufo(7, 1, .55); subida(6, 1.75, .6); marca('subida', 7); corte(7, 3, 1)
poe(suga(supersaw([57, 64, 69], .4), .4), T(8) - .4, .8)
# 8: duas pancadas, uma para cada palavra
for b, ns in ((0, [45, 57, 64, 69]), (2, [41, 57, 65, 69])):
    poe(sala(supersaw(ns, .7), 2.2, .5), T(8, b), .55, em='musica'); poe(impact(), T(8, b), 1.1); poe(b808(ns[0] - 12, .8), T(8, b), .8, em='graves'); poe(prato(), T(8, b), .4); marca('pancada', 8, b)
poe(riser(.8), T(8, 2.2), .35); rufo(8.75, .25, .4)
# 9 e 10: tudo junto e a última batida ecoando
queda(9, 1.1, 'cores'); ritmo('funk', 9, 1); grave808([36], 9); toca(nivela(m.corta('resto', 9, 1), -16), 9)
for b in range(4): poe(sala(supersaw([[60, 64, 67, 72], [59, 62, 67, 71], [57, 60, 64, 69], [60, 65, 69, 72]][b], .3), 1.5, .4), T(9, b), .34, em='musica')
poe(sala(supersaw([45, 57, 60, 64, 69], 1.0), 3, .6), T(10), .55, em='musica'); poe(impact(), T(10), .9); poe(b808(33, 1.3), T(10), .7, em='graves'); poe(bell(81), T(10), .35, eco=.8); poe(bell(88), T(10, .5), .25, eco=.8); marca('fim', 10)
fechar('trilha.wav', fade=.5)
