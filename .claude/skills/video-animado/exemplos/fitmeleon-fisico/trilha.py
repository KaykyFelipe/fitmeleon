# "Físico": remix de 60 s em funk 150, a 147 BPM, o andamento da própria gravação (a voz não é esticada).
# A música não vem no exemplo (é obra de terceiros). Com o seu arquivo em musica.mp3:
#   .venv/bin/python analisar.py musica.mp3 && .venv/bin/python separar.py musica.mp3 && .venv/bin/python trilha.py
# Os números dos compassos são os da música usada aqui; em outra, troque pelos trechos que analisar.py e palavras.py mostrarem.
# Sem a música, as cenas funcionam do mesmo jeito (o mapa.json já vem) e o vídeo sai mudo.
from estudio import *
import som, estudio
Q = 60 / 147; sessao(dur=60, bpm=147); m = Musica('musica.mp3'); T = compasso
C_ = lambda parte, c, n=1, **k: m.corta(parte, c, n, **k)
AM, FA, RE, SOL = ([57, 60, 64, 69], 33), ([57, 60, 65, 69], 29), ([57, 62, 65, 69], 38), ([55, 59, 62, 67], 31); HARM = [AM, AM, FA, FA, RE, RE, SOL, SOL]
mono = lambda x: st(x.mean(0))

# 0 a 2 · digital: a música sai do alto-falante do celular. Um toque por batida, o celular desliga
r = mono(radio(C_('tudo', 5, 2))); toca(nivela(r, -21), 0)
toca(nivela(fita(mono(radio(C_('tudo', 7, 1, batidas=2))), .75, 1.4), -21), 2)
for b in range(8): poe(tecla(), T(0, b) + .01, .5); poe(flt(noise(.07), 'band', [900, 3500]) * np.hanning(int(.07 * SR)), T(0, b) + .02, .16)
poe(desce(.35), T(2, 1.7), .3); poe(click(), T(2, 2), .5); marca('desliga', 2, 2)
poe(coracao(), T(2, 2.5), .55)
# 3 e 4 · só a voz, no escuro. A placa pisca nas palavras e acende na palavra-título
toca(sala(nivela(C_('voz', 111, 2), -18), 2.4, .35)[:, :int(T(2) * SR)], 3)
for t, v in ((T(3), .12), (T(3, 1.5), .16), (T(3, 3), .2), (T(4, .5), .22)): poe(bipe(.05, 120) + flt(noise(.05), 'high', 4000) * .2, t, v)
marca('fisico', 4, 1.6); poe(b808(33, 1.1), T(4, 1.6), .55, em='graves'); poe(impact(), T(4, 1.6), .45); poe(riser(.9), T(5) - .92, .42); poe(suga(C_('tudo', 113, 1), .5), T(5) - .5, .8)
# 5 a 12 · refrão inteiro, com a bateria reforçada
queda(5); toca(nivela(C_('tudo', 113, 8), -13), 5); ritmo('pista', 5, 7, nivel=3, vol=.55)
for c in range(5, 12): ns = HARM[(c - 5) % 8][0]; [poe(supersaw([n + 12 for n in ns], .14), T(c, b), .13, em='musica') for b in (.5, 1.5, 2.5, 3.5)]
bumbo(T(12), .6); marca('fisico', 12, 1.57); poe(impact(), T(12, 1.57), .8); poe(prato(), T(12, 1.57), .35)
for c in (6, 8, 10, 12): poe(whoosh(.36), T(c) - .24, .4, .4)
# 13 a 16 · respira: o teclado da introdução, sem bateria
toca(nivela(sala(filtro(C_('resto', 9, 4), 900, 5000), 2.0, .35)[:, :int(T(4) * SR)], -20), 13); toca(nivela(filtro(C_('baixo', 9, 4), 260), -23), 13); poe(desce(1.2), T(13), .4)
for i, c in enumerate((15, 16)): poe(whoosh(.4), T(c) - .26, .25, -.4)
for i in range(12): poe(marimba([69, 72, 76, 81, 76, 72, 74, 77, 81, 79, 83, 86][i], .5), T(15, .5 + i * .25), .16, (-1) ** i * .4, eco=.3)
# 17 a 20 · a voz sozinha volta e tudo acelera. Na última batida, silêncio: só uma gota caindo
toca(nivela(C_('voz', 37, 2), -17), 17, eco=.12); toca(nivela(filtro(C_('resto', 37, 2), 400, 6000), -21), 17); ritmo('pista', 17, 2, nivel=1, vol=.5)
g = np.hstack([gagueira(C_('resto', 38, 1), (1, 1, 1, 1)), gagueira(C_('resto', 38, 1), (.5, .5, .5, .5, .25, .25, .25, .25, .25, .25, .25, .25))]); toca(nivela(filtro(g, 500, 7000, tipo='agudo', curva=1.8), -19), 19); rufo(19, 2, .5); subida(17, 3.75, .5); corte(20, 3, 1); marca('gota', 20, 3)
poe(np.sin(2 * np.pi * np.cumsum(np.linspace(1900, 700, int(.33 * SR))) / SR) * np.linspace(0, 1, int(.33 * SR)) ** 2, T(21) - .36, .1)
# 21 a 28 · segunda queda: funk 150. Voz inteira, bateria e baixo todos novos
queda(21, 1.15, 'queda2'); poe(bubble(.3), T(21) + .03, .3); poe(pop(300, .16), T(21), .7)
toca(nivela(C_('voz', 73, 8), -13.5), 21, eco=.08); toca(nivela(filtro(C_('resto', 73, 8), 300, tipo='agudo'), -21), 21); ritmo('funk 150', 21, 7, nivel=3); grave808([h[1] for h in HARM[:7]], 21, desenho='x..x..x...x..x..', vol=.55)
for c in range(21, 28):
    ns = HARM[c - 21][0]; [poe(supersaw([n + 12 for n in ns], .13), T(c, b), .2, (-1) ** int(b * 2) * .3, em='musica') for b in (0, .75, 1.5, 2.5, 3)]
for i in range(8): poe(whoosh(.3), T(21, i * 2) - .2, .3, (-1) ** i * .5); marca('troca', 21, i * 2)
bumbo(T(28), 1); poe(b808(31, .6), T(28), .5, em='graves'); marca('fisico', 28, 1.55); poe(impact(), T(28, 1.55), .9); poe(prato(), T(28, 1.55), .45); poe(b808(33, 1.0), T(28, 1.55), .6, em='graves'); rufo(28.5, .5, .4)
# 29 a 32 · refrão final com tudo. Corta seco na última batida
queda(29, .9, 'medalhas'); toca(nivela(C_('voz+resto+baixo', 89, 4), -13.5), 29); ritmo('pista', 29, 4, nivel=3); ritmo('funk 150', 29, 4, nivel=3, vol=.55, sem='bpho')
for i in range(6): poe(bell([81, 84, 88, 86, 89, 93][i], 1.4), T(29, i * 2), .22, (-1) ** i * .4, eco=.3); poe(clank(), T(29, i * 2), .16)
subida(31.5, 1.25, .35); corte(32, 3, 1); marca('silencio', 32, 3)
# 33 a 36 · o nome acende. No fim, a palavra-título volta do alto-falante do celular
for c, b, ns, n in ((33, 0, [45, 57, 60, 64, 69], 33), (33, 2, [41, 57, 60, 65, 69], 29), (34, 0, [45, 57, 60, 64, 69, 76], 33)):
    k = c == 34; poe(sala(supersaw(ns, 1.4 if k else .7), 2.6, .5), T(c, b), .6 if k else .48, em='musica'); poe(impact(), T(c, b), 1.1); poe(b808(n, 1.5 if k else .75), T(c, b), .75, em='graves'); poe(prato(), T(c, b), .5 if k else .3); marca('pancada', c, b)
poe(riser(.7), T(34) - .72, .25); poe(sala(nivela(mono(radio(m.corta('voz', 112, batida=1, batidas=3))), -20), 1.4, .25), T(35, .6), 1.0); poe(click(), T(36, .2), .5); marca('fim', 35, .6 + .57)
# efeitos da tela: cada toque, queda e troca tem o seu som
poe(click(), T(8, 2), .5); poe(whoosh(.3), T(8, 2), .3); poe(whoosh(.35), T(9) - .1, .35, -.3); poe(impact(), T(9) + .3, .35); poe(whoosh(.5), T(10) - .3, .35, .5)
poe(suga(C_('tudo', 12, 1), .4), T(12, 1.57) - .4, .5); poe(b808(33, .7), T(16), .3, em='graves'); poe(pop(500, .12), T(16), .4)
poe(click(), T(17) + .04, .45)
for i in range(6): poe(pop(420 + i * 90, .09), T(17, .25 + i * .5), .28, (-1) ** i * .3)
poe(click(), T(18), .5); poe(whoosh(.28), T(18), .25); poe(click(), T(18, 2), .5); poe(whoosh(.35), T(18, 2) + .03, .35)
for i in range(6): poe(bubble(.16), T(18, 3) + i * .07, .14, (-1) ** i * .5)
for i, b in enumerate((0, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 6.25, 6.5, 6.75)): poe(clank(), T(19, b), .2 + .015 * i, (-1) ** i * .25)
poe(desce(.6), T(25), .25); poe(whoosh(.7), T(25), .3); poe(impact(), T(25, 2), .45); poe(whoosh(.8), T(27) - .1, .4)
poe(whoosh(.35), T(31, 3), .35); poe(whoosh(.4), T(32, 2.1), .35)
for d in (0, .08, .15): poe(bipe(.05, 120) + flt(noise(.05), 'high', 4000) * .25, T(35, .6) + .23 + d, .22)
fechar('trilha.wav', fade=.5)
