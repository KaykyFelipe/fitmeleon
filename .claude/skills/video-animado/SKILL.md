---
name: video-animado
description: Cria vídeos animados (motion graphics) em código e entrega o MP4 com trilha e efeitos próprios. Serve para apresentar um app ou uma tela, mostrar "como ficaria", lançar uma função, fazer Reels, TikTok, Stories, anúncio ou abertura, com textos criativos, celular, toques, gráficos, 3D, transições em que uma forma vira a outra, luz volumétrica, desfoque de movimento e som na batida. Usar quando pedirem "faz um vídeo", "vídeo do app", "vídeo do Fitmeleon", "vídeo de lançamento", "vídeo para Reels", "animação da tela", "motion", "refaz o vídeo", "outra versão do vídeo" ou "ajusta a cena". Não usar para episódios de terror em cartoon nem para vídeo gerado por IA com pessoas e cenários reais.
---

# Vídeo animado

O vídeo é uma página HTML em que cada quadro sai só do tempo `t`. O navegador fotografa várias vezes por quadro, como o obturador de uma câmera, e daí vem o desfoque de movimento. O ffmpeg junta. O som vem da skill `remix-musica`, que também entrega um mapa de batidas para a imagem seguir.

Pasta desta skill (`$SKILL` abaixo): a que contém este arquivo.

## Passo a passo

1. **Entenda antes de desenhar.** Leia o projeto: propósito, telas, cores, fontes, mascote, tom dos textos. Se der, rode o app e fotografe as telas. Os desenhos saem do código e dos arquivos reais, não da memória.
2. **Decida sozinho o que tem padrão:** vertical 1080 × 1920, 30 qps com desfoque, português do Brasil, 20 a 30 s. Pergunte só o que muda o vídeo e não dá para descobrir.
3. **Som primeiro.** Se a pessoa mandou uma música, analise e escolha o gancho com a skill `remix-musica` antes do roteiro: o andamento define a duração de cada cena.
4. **Escreva o roteiro** em uma tabela de compassos: compasso, som, cena, texto na tela e **em que o elemento principal se transforma** para virar a próxima cena. Se essa última coluna tiver buracos, ainda não está pronto.
5. **Crie o projeto** numa pasta de trabalho fora do repositório:
   ```bash
   bash "$SKILL/novo.sh" <pasta> --marca fitmeleon           # ou --marca modelo
   ```
   `--remix` instala o que é preciso para trabalhar com música pronta. Com `--exemplo` o projeto parte de um vídeo pronto: `fitmeleon-fisico` (teaser de 1 minuto em neon, telas do app e palavra na voz; o mais completo), `fitmeleon-remix` (20 s, uma forma vira a outra) ou `fitmeleon-app` (1 minuto, colorido, muitas telas).
6. **Ajuste `video.config.js`** (`fps: 30, desfoque: 16, obturador: 180, grao: 2`, `bpm` do remix) e escreva as cenas em `scenes/`. Funções em `referencias/api.md` e `referencias/cinema.md`; efeitos prontos em `referencias/cenas.md`.
7. **Olhe a cada arquivo de cena**, não só no fim. Abra a imagem e corrija antes de seguir. A folha não mostra o desfoque; para ver, renderize 1 s.
   ```bash
   node folha.js f1.png 8..14:4               # trecho, 4 quadros por segundo
   LARG=460 COLS=4 node folha.js f2.png 9 11  # poucos quadros, grandes
   ```
8. **Feche a trilha** com os tempos reais: `node eventos.js`, depois `.venv/bin/python trilha.py`. Ela grava `trilha.wav` e `mapa.json`.
9. **Renderize e feche.** Rode em segundo plano: com desfoque, de 9 a 20 s por segundo de vídeo com 4 núcleos. O teaser de 1 minuto levou 20 minutos.
   ```bash
   node render.js && bash fechar.sh nome-do-video
   ```
   Prévia sem desfoque: `node render.js --rascunho` e `bash fechar.sh previa rascunho`. Mudou uma cena? `node render.js --de 14 --ate 16`.
10. **Confira.** `fechar.sh` mede quadros, tamanho, volume e trechos parados. `.venv/bin/python conferir.py trilha.wav nome-do-video.mp4` mede se os cortes caem no som. Abra a folha final. Toda `FALHA` se resolve antes de entregar.
11. **Entregue** o MP4 e um zip do projeto sem `node_modules`, `.venv`, `partes`, `rascunho` e `instrumentos`.

## Direção

O que separa um vídeo bom de um que parece feito por estúdio:

- **Uma forma nunca some, ela vira outra.** A linha é uma pálpebra; a pupila vira pista, anilha, bola, laranja, relógio e gráfico; a tela inteira encolhe até virar um botão. Escolha um elemento que atravesse o vídeo. Corte seco só na queda.
- **Parado, depois explosão.** Movimento o tempo todo cansa. Segure o quadro quase imóvel por uma batida e gaste tudo em 5 quadros. A curva é `expo.inOut` ou `expo.out`, quase nunca linear.
- **Uma ideia por batida forte, um texto por vez.** Frases de 2 a 5 palavras. Ou o texto é gigante, ou é pequeno com muito espaço em volta. O meio-termo parece slide.
- **A história cabe em uma frase:** a dor que a pessoa reconhece, a virada, o produto resolvendo, o nome. A primeira frase não fala do produto.
- **O mascote atua.** Olha para o que vai entrar, pisca, se assusta, amassa ao cair. Se a marca não tem mascote, dê vida ao símbolo.
- **Poucas cores, fundo vivo.** Uma cor domina cada momento, com luz líquida por trás. Entre os blocos coloridos, quadros quase pretos ou quase brancos para descansar.
- **O final é um acontecimento.** Tudo escurece, silêncio, o nome se acende com luz no ar e reflexo no chão, uma pancada por palavra. Depois segure o nome e a frase por pelo menos 1,5 s.
- **O texto faz o que diz.** "levanta" é erguido, "evoluiu" cresce como gráfico, "igual" fica cinza e repetido.
- **A palavra acende quando é cantada.** Se o título da música conversa com a marca, faça dele o refrão visual: a mesma palavra em três formas diferentes, cada uma no instante exato da voz (`palavras.py`, na skill `remix-musica`).
- **Mostre a tela e saia dela.** O celular aparece com a tela real, e o que importa salta para fora em tamanho de quadro: o corpo, o percurso, a chama. Tela pequena o vídeo inteiro ninguém lê.
- **A imagem ouve a música.** Use `SOM.bumbo(T)` em escala, luz e tremor, sempre pouco: 1 a 3 %. O auge do movimento cai na batida, não o começo dele.
- **Legível no celular da pessoa.** Título a partir de 90 px, apoio a partir de 40 px no quadro de 1080. Nada importante nos 250 px de cima e nos 350 px de baixo, onde o Instagram põe os botões.
- **Cor nunca sozinha.** Ícone ou nome junto da cor. No Fitmeleon, o azul de Corrida e o roxo de Academia se confundem para quem tem daltonismo.
- **Ideia nova em cada vídeo.** Os achados dos exemplos são do Fitmeleon e já foram usados. Aprenda a técnica, crie outra ideia. Referência que a pessoa mandar ensina ritmo e acabamento, não é para copiar cena, frase ou personagem.

## Imagens reais

Comida, pessoas e lugares em foto dão outra textura. Use fotos da pessoa ou do projeto. Gerar imagem em serviço pago (como o Mage) só com o preço dito antes e o sim dela. Recorte com fundo transparente, luz parecida entre todas, e mostre na folha antes de usar.

## Armadilhas

- `letreiro`, `liquido` e `SOM` recebem o tempo do vídeo (`T`), não o da cena (`t`). Trocar os dois mostra o final antes da hora.
- Máscara, traço de SVG, canvas (inclusive `neon` e `mosaico`) e 3D em CSS não entram na medição do desfoque. Marque o trecho rápido com `rapido(de, ate)`; `iris` e `forma().vai` já fazem isso.
- Escurecer uma cor não é só baixar a luz: laranja vira marrom. Use `tons(cor)`, que muda o matiz junto.
- `neon({ chao })` apaga o que estiver desenhado abaixo do chão para pôr o reflexo. Com `grade` ou celular ali embaixo, use `chao: 0`.
- Mudou uma peça que um vídeo pronto usa? Fotografe os mesmos instantes antes e depois e compare os pixels; no olho, desenho trocado passa.
- Nada de `transition` e `animation` do CSS, `Date`, `Math.random` ou `setTimeout`: o render pula no tempo e o quadro sai errado. Use a linha do tempo, `t` e `rng(semente)`.
- Em `fromTo` com `stagger`, `immediateRender: false` mostra o estado final antes da hora. Deixe o padrão, ou use `gsap.set` e depois `.to`.
- Uma propriedade, um dono: se o GSAP move `transform`, o `tick` usa `translate`, `scale` ou `rotate` separados, ou um elemento por fora.
- Cada cena dura até 0,5 s depois do começo da próxima, para a onda ter o que cobrir. Sem isso, pisca preto.
- Tremor no quadro inteiro mostra a borda: dê ao fundo `box-shadow: 0 0 0 40px <cor>`.
- `url("...")` dentro de `style="..."` quebra o atributo. Defina por JavaScript.
- Movimento combinado, como corda e pulo, sai fora de fase com facilidade. Veja a 8 quadros por segundo.
- Cada compasso recebe um só `groove` ou `ritmo`. Dois no mesmo dobram o bumbo; o fechamento avisa.

## Honestidade e limites

- Você vê os quadros, mas não ouve o som. Diga isso e peça para a pessoa escutar.
- Música famosa em propaganda precisa de autorização. A skill `remix-musica` diz como avisar.
- Em vídeo de "como ficaria", diga quais telas já existem no app e quais são conceito.
- Serviços pagos (geração de imagem, voz ou vídeo) só com o preço informado e o sim da pessoa.
- Não coloque MP4 nem `node_modules` no repositório. Só mexa no repositório se pedirem, seguindo o `CLAUDE.md` dele.
- Não imite marca de terceiros nem use a imagem de pessoas reais sem autorização.

## Marca nova

Crie com `--marca modelo` e preencha `brand.js` (cores, ícones, mascote, marca d'água) e `brand.css` (fontes e variáveis). As fontes do Google vêm pelo npm, no pacote `@fontsource/<nome>`. Se a pessoa for fazer mais vídeos dessa marca, ofereça guardar os dois arquivos em `marcas/<nome>/` da skill.
