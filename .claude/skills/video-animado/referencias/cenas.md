# Efeitos prontos no exemplo

Em `exemplos/fitmeleon-app/scenes/`. Procure pelo nome da cena no arquivo e copie o trecho. São técnicas: troque a ideia e o visual pela marca do vídeo.

| Efeito | Arquivo, cena | Técnica |
|---|---|---|
| Texto em volta de um olho que abre e segue | s1, `olho` | Letras medidas e giradas em arco, pálpebra por máscara |
| Palavra correndo com rastro | s1, `corre` | Cópias atrasadas e linhas de contorno ao fundo |
| Palavra erguida como barra | s1, `levanta` | Boneco de frente; a barra segue a mão |
| Letras pulando corda | s1, `pula` | Pulo e corda com a mesma fase, letra amassa ao cair |
| Palavra mordida, com migalhas | s1, `come` | Círculos da cor do fundo e partículas com gravidade |
| Cores que viram o logo | s1, `logo` | Faixas que encolhem, impacto com tremor curto |
| Contador em caracol, com pegadas | s2, `hoje` | Traço que se desenha e marcas que acendem no caminho |
| Cartão que salta e enche de líquido | s2, `hoje` | Onda em SVG recortada pela silhueta |
| Pilha de pastas, abrir e papéis em leque | s3, `fichas` | Fundo, papéis e frente em camadas; frente gira em 3D |
| Botão que cresce até virar a próxima cena | s3, `fichas` | Largura, altura e raio na linha do tempo |
| Contagem 3, 2, 1 com peso caindo | s3, `treino` | Batidas exatas e escala que chega de fora |
| Título pintado a pincel | s4, `corpo` | Máscara com traço grosso que se desenha |
| Corpo pintado por dia, com respingos | s4, `corpo` | Cor que nasce branca e assenta |
| Chama que acende e pula de número | s4, `sequencia` | Ondulação por seno e mola amortecida |
| Medalha 3D pescada pela língua | s4, `medalhas` | Three.js com SVG por trás da tela |
| Letras que crescem como barras | s5, `evolucao` | Escala por letra a partir da base |
| Gráfico com personagem na ponta | s5, `evolucao` | `getPointAtLength` e recorte que acompanha |
| Objetos caindo com peso | s5, `prato` | Queda acelerada, amassa e volta |
| Ficha criada: lápis, cor e papéis entrando | s6, `nova` | Recorte por largura e arco em dois tempos |
| Mosaico que se reorganiza em gráfico | s6, `perfil` | Peças que viram e trocam de cor no meio |
| Chaves com olhos e tela que se camufla | s7, `config` | O último elemento vira o começo da próxima cena |
| Assinatura com escrita à mão | s7, `final` | Logo na batida, frase, sublinhado e marca |

## Do teaser de 20 s, `exemplos/fitmeleon-remix/scenes/`

| Efeito | Arquivo, cena | Técnica |
|---|---|---|
| Multidão igual e cinza que para com o toca-discos | s1, `igual` | Grade de bonecos com o mesmo tempo, que desacelera junto do som |
| Tela que fecha até virar uma linha | s1, `igual` | `forma` com conteúdo compensado |
| Linha que é pálpebra e pulsa como coração | s1, `olho` | Escala por batimento, duas pancadas |
| Olho que abre e a câmera que mergulha na pupila | s1, `cor` | `camera` com zoom calculado para a pupila ter o tamanho do próximo círculo |
| Círculo que vira seis objetos sem sair do lugar | s2, todas | Moldura `parte()` com varredura de um lado diferente por vez |
| Anilha que gira e vira barra montada | s2, `Academia` | Discos empilhados em 3D de CSS |
| Bola que quica na batida e amassa | s2, `Crossfit` | Parábola por batida, sombra e anel no chão |
| Fruta que abre em gomos | s2, `Dieta` | Gomos com raio que passa do ponto |
| Ficha que se escreve sozinha | s3, `ficha` | `folder` e `digitado`, com evento por tecla |
| Número que salta junto com a gagueira da música | s3, `sequencia` | Mesmos tempos do efeito `gagueira` na trilha |
| Nome que se acende, sobe e empurra o outro | s4, `estreia` | `letreiro` com a pancada em `luz`, `raio` e `nucleo` |
| Mascote que cai em cima do nome e muda de cor | s4, `estreia` | Queda em 0,17 s, amassa, faíscas com `jorro` |

## Do teaser de 1 minuto em neon, `exemplos/fitmeleon-fisico/scenes/`

| Efeito | Arquivo, cena | Técnica |
|---|---|---|
| Feed infinito, um dedo por batida, tempo de tela subindo | s1, `digital` | Uma tira só, com um avanço por batida |
| Tela que apaga e a linha vira batimento | s1, `digital` e `placa` | Escala até um fio, depois tubo com `p` e `de` |
| Placa que acende palavra por palavra com a voz | s1, `placa` | `falha` nos tempos do canto; mergulho dentro da letra O |
| Modalidades com rastro colorido e sol com frestas | s2, `modalidades` | `boneco` com `eco`, `sol`, `grade` |
| Celular em contorno de neon; o corpo sai da tela | s2, `corpo` | Contorno na mesma escala do `phone`, aproximação de 0,3 s |
| Celular largado no chão contando repetições | s3, `treino` | 3D de CSS, quica com seno amortecido |
| Corrida vista de trás que sobe até o mapa | s3, `corrida` | `percurso` e `chao3d` |
| Palavra como carga da barra | s3, `levanta` | A barra segue a mão do boneco |
| Tela aberta em camadas flutuantes | s4, `camadas` | Um `translateZ` por cartão; um ponto por nota da música |
| Menu em cascata, escolha e post com o percurso | s4, `postar` | Círculo de recorte a partir do toque |
| Anilhas que são as barras do gráfico | s5, `anilhas` | Uma por gagueira da música; a barra enverga |
| Gota que cai no silêncio | s5, `anilhas` | Tudo apaga menos ela; o impacto é a queda |
| Oito palavras gigantes que fazem o que dizem | s5, `pSUA` a `pLEVANTA` | Cena gerada por lista, com o cartão real da biblioteca |
| Mosaico que vira palavra | s6, `sessenta` | `mosaico`, zoom em progressão geométrica |
| Medalhas que batem na tela | s7, `medalhas` | Three.js, uma por sino, tremor curto |
| Tela que encolhe, vira celular e cai no bolso | s7, `medalhas` | O bolso apaga o neon que passa por trás |
| Letreiro final em que uma palavra queima | s7, `letreiro` | A piada da abertura volta no fim |

## Como abrir os exemplos
```bash
bash "$SKILL/novo.sh" <pasta> --marca fitmeleon --exemplo fitmeleon-fisico
cd <pasta> && node folha.js tudo.png 0..60:1
```
