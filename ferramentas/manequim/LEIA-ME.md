# Manequim dos exercícios

Gera as imagens de `assets/moves`, `assets/sports`, `assets/body` e `assets/gear`, e os índices delas em `src/workouts`. O app não usa nada daqui: só as imagens prontas.

## Exercício novo

1. Ponha o exercício em `src/workouts/catalog.ts`.
2. Crie a pose dele no arquivo do grupo (`moves.py`, `mais.py`, `mais_costas.py`, `mais_bracos.py`, `mais_pernas.py` ou `maquinas.py`), copiando a de um parecido. Ela diz onde ficam mãos, pés e tronco no começo e no fim, qual é o aparelho e de que lado a câmera olha.

   Escreva o braço em ângulos, como num guia de execução: `alt` é a altura dele em relação ao tronco (0 ao lado, 90 na linha do ombro), `frt` é quanto ele vai para a frente (negativo é atrás do tronco) e `cot`, a abertura do cotovelo (180 é esticado). As mãos andam em arco, como de verdade. Ligar dois pontos em linha reta entorta o movimento no meio do caminho.

   O corpo inteiro acompanha. Em volta do movimento principal, passe a pose por `vivo`: o tronco, a escápula, a cabeça, o quadril e o punho andam um pouco também. Sem isso, o boneco parece travado. Para puxar e remar, use `preso`: o braço começa esticado, com a escápula solta, e a mão vai em linha reta.

   O aparelho entra inteiro: estrutura, apoios, braço que se move e, quando houver, a torre de pesos (`tower` em `gear.py`), que sobe junto com o esforço. Toda peça precisa estar presa em outra até chegar ao chão, e a que se move gira em um eixo com a medida fixa: use `Alavanca`, de `maquinas.py`, ou o encontro de dois círculos, como em `elo`.
3. Rode, com Python 3.13 e o Node do projeto:

```bash
bash ferramentas/manequim/gerar.sh
```

Cada exercício leva de três a quatro minutos. Com `PROCESSOS=4`, são quatro de cada vez, em uma máquina com 16 GB de memória. Se o comando parar no meio, ele aproveita os quadros prontos. Na primeira vez, o comando também baixa o Blender para Python, o corpo e a base de anatomia (cerca de 2 GB ao todo) e monta o corpo, o que leva uns cinco minutos. É preciso ter um compilador C (`cc`), `curl` e `unzip`.

Para movimento que anda em círculo, como a corrida, a pose do fim emenda na do começo. Ponha o `id` e o número de quadros em `CICLO`, em `quadros.py`. Em `VOLTAS`, diga quantas voltas ele dá em 14 segundos, que é o ritmo dele.

Se o movimento é o mesmo de outro exercício, só com outro nome ou outro ritmo, não desenhe de novo: ponha os dois em `IGUAL`, no mesmo arquivo.

O mesmo arquivo diz quantos quadros cada movimento tem: são 31 em duas folhas. Quem quase não sai do lugar fica com 16, e o mais rápido leva 46. Diz também quem começa descendo (`DESCE`), porque a descida é mais lenta que a subida.

4. Rode os testes: um deles confere se todo exercício do catálogo tem imagem.

Para olhar uma pose antes de gerar tudo: `v/bin/python previa.py saida.png 600 supino-reto:0,supino-reto:1`. O número depois do `id` é o ponto do movimento, de 0 a 1.

Para ver se ele flui: `v/bin/python filme.py saida.png supino-reto 7`. Sai o movimento em sete quadros pequenos, lado a lado.

Antes de gerar, rode `v/bin/python conferir.py`. Ele acusa o exercício em que a mão não chega na barra ou o pé escorrega. O burpee aparece sempre: nele a mão sai mesmo do chão.

Depois rode `v/bin/python colide.py supino-reto`. Ele procura o que não pode: barra ou máquina entrando no corpo, antebraço dentro do tronco, pé abaixo do chão e corpo solto no ar. Encosto de estofado, de poucos milímetros, é normal. Sem `id`, ele e o `saltos.py` olham todos os exercícios.

Para medir a execução, `v/bin/python angulos.py supino-reto` mostra os ângulos de cotovelo, ombro, joelho e quadril ao longo do movimento. Compare com um guia antes de desenhar.

Para refazer um que já existe, passe o `id` dele. `corpo` refaz o corpo da escolha de músculos, e `aparelhos`, os equipamentos dos filtros. O quadro que aparece parado nas listas se escolhe em `still.json`, de 0 (começo) a 1 (fim).

## Esportes

O gesto de cada um dos 17 esportes de "Mais esportes" fica em `gestos.py`. Ele é escrito em instantes: em que segundo o corpo está em cada pose, onde está a bola e qual pé apoia. O programa liga um instante ao outro sem parar no meio. A volta termina na mesma pose do começo.

São de 48 a 96 quadros por gesto, conforme a duração dele (`quantos`, em `esporte.py`), mais juntos onde o corpo anda rápido. O ritmo vai junto, em `pace`, no índice `src/workouts/sport-art.ts`.

```bash
bash ferramentas/manequim/gerar.sh esportes judo,natacao
```

Cada esporte leva de cinco a dez minutos. Antes, olhe com `v/bin/python filme_esporte.py saida.png judo 12` e procure encontrões com `v/bin/python colide_esporte.py judo`.

No judô, os dois lutadores usam quimono (`quimono.py`). Ele nasce do próprio corpo, um pouco maior, e dobra com os mesmos ossos. A faixa recebe a cor do esporte, como um músculo aceso, e as pegadas na gola e na manga são refeitas a cada quadro.

O golpe é o ippon seoi nage. Ele acaba com o parceiro no chão, então a volta não fecha sozinha: em `fim`, o último trecho se desfaz no começo.

Com a perna no ar, a inclinação do pé (`pf`) se mede pela canela. Para o pé que sai pouco do chão, como na dança, use `passo`, que nunca perde a direção.

## Os arquivos

| Arquivo | O que faz |
|---|---|
| `malha.py` | O corpo em repouso, com olhos, ossos e textura |
| `encaixe.py` | Encaixa a anatomia no corpo e descobre que músculo está em cada ponto |
| `anatomia.py`, `textura.py`, `rast.c` | Volume, sulcos e direção das fibras |
| `pintura.py`, `cor.py` | Rosto, cabelo, short e a pintura final do corpo |
| `man.py` | Os ossos e a conta que leva mãos e pés ao lugar certo |
| `gear.py` | Barras, halteres, bancos, polia, máquinas |
| `moves.py` | As primeiras 109 poses, as funções que elas usam e como o corpo acompanha cada uma |
| `mais.py`, `mais_costas.py`, `mais_bracos.py`, `mais_pernas.py` | As outras poses: peito; ombros, costas e lombar; braços e abdômen; pernas, glúteos e funcionais |
| `maquinas.py` | Bicicletas, elíptico, escada e supinos na máquina. Em `Alavanca`, o braço da máquina gira no eixo sem esticar e leva a mão |
| `quadros.py` | Quantos quadros e folhas cada movimento tem, quem começa descendo, quem anda em círculo e quem usa as imagens de outro |
| `look.py`, `frame.py`, `bake.py` | Luz, materiais, músculos acesos e câmera |
| `previa.py`, `filme.py` | Mostram uma pose ou o movimento inteiro antes de gerar |
| `conferir.py`, `angulos.py` | Medem a pose: se a mão chega, se o pé escorrega e os ângulos de cada junta |
| `colide.py` | Procura o que atravessa o corpo, o chão ou o aparelho |
| `saltos.py` | Mede o movimento: cotovelo ou joelho que pula de um quadro para o outro e antebraços que se cruzam |
| `esporte.py`, `gestos.py` | Os gestos dos esportes: as contas que ligam os instantes e as poses de cada um |
| `quimono.py` | O quimono do judô: calça, paletó, gola, abas e faixa |
| `filme_esporte.py`, `colide_esporte.py` | A prévia e a conferência dos gestos |
| `final_esporte.py`, `pack_esporte.py` | Desenham os quadros dos esportes, juntam em folhas e escrevem o índice |
| `final.py`, `body.py`, `equip.py` | Desenham os quadros em `out/` |
| `pack.py`, `packbody.py`, `gearpack.py`, `index.py` | Juntam os quadros e escrevem os índices |

## Licença

O corpo e os pesos dos ossos vêm do MakeHuman e do MPFB, em domínio público (CC0).

A posição dos músculos vem do BodyParts3D: *BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International*. A [licença](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) permite adaptar e usar em produto, desde que o crédito apareça. No app, ele fica em Configurações, Créditos (`src/legal/credits.ts`): não tire de lá. O reto do abdômen, o grande dorsal, o serrátil e a lombar não vêm dessa base; foram desenhados por nós.

O volume, as fibras, o rosto, as poses, os aparelhos e a luz são do Fitmeleon.

As poses mostram a ideia do movimento e ainda precisam da revisão de um profissional de educação física.
