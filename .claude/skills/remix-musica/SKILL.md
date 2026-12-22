---
name: remix-musica
description: Cria remix e trilha sonora em código a partir de uma música que a pessoa envia (ou do zero, sem música). Descobre andamento, tom e refrões, separa voz, bateria, baixo e instrumentos, recorta na batida, acelera ou muda o tom e monta um arranjo novo com queda, silêncio, fita parando, gagueira, 808, tamborzão de funk, drum and bass, house, trap e efeitos sonoros, com volume pronto para rede social. Usar quando pedirem "faz um remix", "remixa essa música", "coloca essa música no vídeo", "trilha do vídeo", "edição na batida", "separa a voz", "acelera a música", "efeitos sonoros", "áudio do Reels" ou enviarem um arquivo de música. Trabalha junto com a skill video-animado, que lê o mapa de batidas gerado aqui.
---

# Remix de música

A pessoa envia um arquivo de áudio. Você entrega um remix curto, montado na batida, e um `mapa.json` com batidas, marcas e energia para o vídeo se mexer junto.

Você não ouve. Por isso cada etapa mede alguma coisa e desenha uma imagem para você ver. Diga isso à pessoa e peça para ela escutar antes de publicar.

Pasta desta skill (`$SKILL` abaixo): a que contém este arquivo.

## Passo a passo

1. **Receba a música.** Precisa ser um arquivo (mp3, m4a, wav, ou um vídeo com o som). Não baixe música de streaming nem do YouTube: peça o arquivo. Sem música, pule para "Trilha original".
2. **Prepare a pasta.** Se houver vídeo, use `novo.sh --remix` da skill `video-animado`, que já traz tudo. Só áudio:
   ```bash
   mkdir remix && cp "$SKILL"/ferramentas/* remix/ && cd remix && bash preparar.sh --remix
   ```
   Ocupa cerca de 2 GB. Rode em segundo plano e vá pensando no arranjo.
3. **Analise.** `.venv/bin/python analisar.py musica.mp3` dá andamento, tom, partes, trechos fortes e estilos que cabem sem deformar a voz. Abra `analise.png` e confira se o compasso 0 cai no tempo forte. Andamento dobrado ou pela metade: `--bpm`. Compasso deslocado: `--forte 1`, `2` ou `3`.
4. **Separe.** `.venv/bin/python separar.py musica.mp3`, em segundo plano (cerca de 1,2 vez a duração). Depois rode a análise de novo: com a voz isolada, os trechos sugeridos melhoram.
5. **Escolha o gancho.** Um trecho de 1 a 4 compassos que a pessoa reconhece em 2 segundos. Riff instrumental aguenta mais transformação que voz. Se o nome da música ou uma palavra do refrão conversa com a marca, é esse.
   Para saber em que instante uma palavra é cantada: `.venv/bin/python palavras.py <palavra>` (`--idioma pt` em português). É o que faz o texto acender junto com a voz. Só os tempos são gravados, nunca a letra.
6. **Escolha o estilo** entre os que a análise sugeriu. Até 8 % de mudança na velocidade soa natural; de 8 a 15 %, só com voz picotada ou instrumental; acima disso, troque de estilo.
7. **Desenhe o arranjo** em compassos, junto com o roteiro do vídeo. Modelos em `referencias/arranjo.md`.
8. **Escreva `trilha.py`** com o estúdio. Funções em `referencias/estudio.md`. Exemplos comentados, na skill `video-animado`: `trilha.py` de `fitmeleon-remix` (riff e funk, 20 s) e de `fitmeleon-fisico` (refrão cantado, 60 s).
9. **Meça.** `fechar` já corrige o equilíbrio e o volume. Depois:
   ```bash
   .venv/bin/python conferir.py trilha.wav              # e abra trilha-conferida.png
   .venv/bin/python conferir.py trilha.wav video.mp4    # com o vídeo pronto: os cortes caem no som?
   ```
   Resolva todo `OLHAR` ou explique por que é de propósito.
10. **Entregue** o áudio e o aviso de direitos, em uma frase (veja abaixo).

## O que faz um remix de propaganda funcionar

- **Reconhecer antes de transformar.** O gancho aparece cedo, abafado, como se viesse do outro lado da parede. A queda devolve ele aberto.
- **Refrão cantado, andamento original.** Voz inteira aguenta pouca esticada. Se a música já é rápida, fique no andamento dela e troque a bateria: a 147 BPM, `funk 150` entrou sem mexer na voz.
- **Silêncio é o efeito mais forte.** Um terço de segundo mudo antes da queda (`corte`) vale mais que qualquer subida. Nada pode vazar nele, nem a subida nem o eco.
- **Duas quedas.** A primeira apresenta, a segunda entrega tudo: voz inteira e baixo uns 5 dB mais forte.
- **A quebra esvazia.** Entre as quedas, tire o grave e o bumbo. É onde entram os sons da tela: digitação, papel, clique.
- **O som conta a imagem.** Cada toque, impacto e troca tem o seu efeito. O resto fica quieto.
- **O fim responde ao título.** Pancadas secas, uma para cada palavra do nome, e o último acorde ecoando.
- **Um dono para o grave.** Com 808 novo, use a música sem o baixo original (`'voz+resto'`). `fechar` já abre espaço abaixo de 130 Hz onde o 808 toca.
- **Mesmo tom.** As notas do 808 e dos acordes saem do tom que a análise deu. Música em tom diferente do seu arranjo soa errada mesmo com tudo no tempo.

## Trilha original

Sem música da pessoa, o mesmo estúdio compõe: `ritmo`, `grave808`, `supersaw`, `marimba`, `pad`. Se ela quer "tipo tal música", imite energia, andamento e instrumentos, nunca a melodia.

## Direitos: diga sempre, em uma frase

Remix de música famosa continua sendo obra dos donos da música. Para portfólio, apresentação e teste interno, tudo bem mostrar. Para publicar como propaganda de uma marca é preciso autorização da editora e da gravadora; sem ela, a rede pode tirar o som ou o vídeo. Velocidade ou tom diferente não mudam isso, e não ajude a disfarçar a música para escapar da detecção. Ofereça a alternativa: trocar pelo arranjo original na mesma grade, sem refazer o vídeo.

Para ajudar a escolher a música, leia `referencias/musicas.md`.
