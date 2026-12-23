# Fitmeleon — especificação da versão 1

Baseada em "Fitmeleon: documentação para desenvolvimento" (Diego, 22/12/2026), com as decisões de `docs/decisoes.md` aplicadas e o servidor trocado de Supabase para Firebase.

O Fitmeleon é um app de treino e dieta com feed social, em que cada modalidade tem a sua cor. A versão 1 constrói o que aparece no vídeo v4: feed, novo post, perfil, medalhas e conexão com a saúde do celular. A referência visual é o v4, com duas trocas pedidas depois dele: chama no lugar da folha na sequência e medalhas 3D de metal. O canvas já mostra a chama e as medalhas 3D, então ele é mais atual que o vídeo v4.

O que está marcado como **Proposta** preenche algo que o protótipo não define e pode ser mudado.

## 1. Escopo

Público inicial: quem já treina e combina modalidades (corrida, academia, crossfit e treino em casa).

| Área | Entra na versão 1 | Fica para depois |
|---|---|---|
| Feed | Para você, Seguindo, Explorar, curtir, comentar, compartilhar | Clubes, mensagens diretas |
| Publicar | Seis tipos de post, com texto, foto ou vídeo e local | Edição de vídeo |
| Registrar | Séries e cargas, WOD, treino em casa e refeição, em telas simples | Plano semanal adaptativo, calorias por foto |
| Corrida | Importar do celular ou do relógio, com percurso no mapa | Gravar a corrida ao vivo pelo app |
| Perfil | Resumo, atividades, medalhas, seguidores e seguindo | |
| Evolução | Painel por período: dias de treino, tempo, comparação, recordes, músculos e registro de peso à mão | Medidas do corpo, meta de peso no gráfico, passos, sono |
| Saúde | Apple Saúde e Health Connect | Garmin direto, envio de treino para o relógio |
| Conta | Boas-vindas, perguntas iniciais (onboarding), criar conta e entrar com e-mail e senha, e Google no navegador | Google e Apple no celular, na etapa 6. Montar treino e dieta a partir das respostas |
| Negócio | Tudo grátis | Premium e personal de verdade |

O personal de verdade é só uma ideia por enquanto. O modelo de dados não depende dele.

## 2. Mapa do app

Antes do login: **Boas-vindas** → Começar (perguntas iniciais, seção 2.1) ou Já tenho conta (Entrar) → Aceite dos termos → abas.

Na barra inferior: **Início, Treinos, Dieta, Evolução e Perfil**. O botão de **Novo post** flutua no canto direito, acima da barra. Na área de Treinos, o botão **Tipo de treino** troca entre **Academia, Corrida, Crossfit e Casa**. Explorar é a terceira aba do topo do Início.

- **Início** → Feed (Para você, Seguindo, Explorar) → Menu do Novo post (seis tipos) → Novo post (publica e volta ao feed).
- **Perfil** → Resumo, Atividades, Medalhas → Medalha aberta (ganha ou quanto falta) → Conexões de saúde (o que o app pode ler).
- **Treinos** → área do último esporte aberto (Tipo de treino troca de esporte): corpo pintado, começar ou registrar o treino, números e os três últimos treinos. Academia tem também fichas A, B e C → ficha aberta → treino ao vivo. Biblioteca de exercícios em todas, menos Corrida.
- **Evolução**: painel por período → recorde abre a evolução do exercício ou a atividade.
- **Dieta**: tela ainda não desenhada.

Tamanho de referência das telas: 390 × 844. O canvas tem as medidas exatas.

### 2.1 Perguntas iniciais (onboarding)

Uma pergunta por tela, com animação a cada passagem. O camaleão guia a pessoa e a tela muda de cor: verde no começo, a cor da última modalidade escolhida e laranja na comida. Quatro aberturas de parte seguem sozinhas depois de 2,7 segundos, ou com um toque.

| Parte | Telas |
|---|---|
| Quem é você? | Nome e sobrenome, nascimento, sexo, por onde chegou, sequência e medalhas, comunidade |
| Aonde quer chegar? | Objetivo, **autorização para dados do corpo**, silhueta (dá para pular), altura, peso, meta, ritmo, projeção |
| Qual é a sua cor? | Modalidades, experiência, músculos (até 3), dias e duração, lugar, dia a dia |
| E no prato? | Refeições; estilo, restrições e alergias |
| Final | Lembretes, conexão de saúde, criar conta |

- **Dados do corpo:** a autorização vem antes das perguntas e é separada dos termos. Sem ela, silhueta, altura, peso, meta, ritmo, projeção e alergias não aparecem.
- **Telas que somem:** sem objetivo de peso (Manter, Ainda não sei), não há meta, ritmo nem projeção. Quem só corre não vê a tela de músculos.
- **Segurança:** a meta mínima é o peso do IMC 18,5 para a altura. O ritmo de perda vai até 1% do peso por semana, no máximo 1 kg; o de ganho, até 0,5 kg. A projeção aparece como estimativa, com o aviso de procurar um profissional.
- **Onde ficam as respostas:** só no aparelho até a conta ser criada e os termos aceitos. Depois vão para a área privada. Quem entra numa conta que já existe não leva junto as respostas de outra pessoa.
- **Idade:** menores de 18 anos não passam da tela de nascimento.
- **Saúde e lembretes:** a escolha feita aqui é guardada. O pedido do celular para ler a saúde só abre depois de a conta existir e o consentimento estar registrado. Os lembretes ainda não são enviados (etapa 5).
- As respostas ainda não mudam nada dentro do app: usar para treino e dieta fica para depois.

## 3. Telas

### Início
- **Topo:** logo em neon no centro, notificações com ponto verde à direita e, embaixo, as abas Para você, Seguindo e Explorar em Space Grotesk. A barrinha verde desliza até a aba ativa. O ícone de mensagens fica oculto até existir mensagem direta (**Proposta**).
- **Ao rolar para baixo:** o topo sobe e some inteiro. Na barra, Treinos, Dieta, Evolução e Perfil deslizam para o lado e somem, e a cápsula se recolhe em volta do Início, no canto esquerdo. O botão de Novo post desce para a mesma linha, no canto direito. Os dois continuam funcionando.
- **Ao rolar para cima:** tudo volta, mesmo no meio do feed, sem mudar a posição da página nem a aba escolhida. No topo, a navegação está sempre inteira. Recolher pede 24 pontos de rolagem e voltar pede 16; o efeito elástico não conta. Só o Início se recolhe.
- **Tocar em Início com o Início aberto** volta ao topo do feed.
- **Todo post tem:** foto do autor com aro na cor da modalidade, nome, tempo, tipo e detalhe, menu "…", curtir com número, comentar com número e compartilhar.
- **Curtir:** o coração se preenche com a cor da modalidade.
- **Novo post:** botão redondo verde com um lápis sobre um quadrado. Flutua acima da barra e aparece em todas as abas; fora do Início, some ao rolar para baixo e volta ao rolar para cima.

| Tipo | O que o post mostra | Ação própria |
|---|---|---|
| Refeição | Foto 4:5, refeição do dia | Ver macros: kcal, proteína, carbo e gordura |
| Corrida | Título, distância, ritmo, tempo, mapa, local, recorde | Ver splits |
| Treino | Até 2 fotos lado a lado, duração, séries, volume, exercícios, recorde | Copiar treino |
| Crossfit | Nome do WOD, movimentos, resultado, RX ou adaptado | Nenhuma |
| Casa | Duração, exercícios, dias seguidos | Nenhuma |
| Progresso | Fotos de antes e depois, período | Nenhuma |

O resultado de crossfit no protótipo mostra "3º lugar no box". Isso depende de Clubes e sai da versão 1.

### Explorar
O protótipo tem busca de pessoas, treinos e receitas, Desafios da semana, Em alta perto de você e Quem combina com você. **Proposta:** a versão 1 entrega busca de pessoas, posts em alta e sugestões de quem seguir. Os desafios ficam para a etapa seguinte.

### Menu e tela do Novo post
1. O toque no botão de Novo post abre o fundo desfocado com a pergunta "Que cor tem seu dia hoje?".
2. As opções sobem em cascata: Refeição, Treino, Corrida, Crossfit, Casa e Progresso.
3. A escolha abre o Novo post já com o tipo marcado. O tipo não é perguntado de novo.
4. A tela tem só texto, foto ou vídeo, câmera e local. O botão Postar usa a cor do tipo.
5. O post publicado aparece no topo do feed.

**Estado atual (22/12/2026):** o botão já está nas abas, mas ainda abre um aviso de que os posts chegam junto com o feed, na etapa 3.

| Tipo | Texto de convite |
|---|---|
| Refeição | O que tem no prato hoje? |
| Treino | Como foi o treino? |
| Corrida | Como foi a corrida? |
| Crossfit | Qual foi o WOD de hoje? |
| Casa | O que rolou no treino em casa? |
| Progresso | Conta sua evolução |

**Decidido:** a pessoa registra séries, WOD ou macros na área de treino e na aba Dieta. O Novo post anexa sozinho a última atividade daquele tipo feita nas últimas 24 horas e ainda não publicada, com um "x" para tirar. Sem atividade, o post sai só com texto e foto.

**Decidido:** no primeiro post, o app pergunta quem pode ver ("Todos" ou "Só seguidores") e lembra a escolha, que pode ser trocada a cada post.

### Perfil
- **Cabeçalho:** foto com aro de quatro cores, atividades, seguidores, seguindo, bio, estado da sincronização, Editar perfil e Compartilhar perfil. A engrenagem abre as configurações.
- **Resumo:** o card Esta semana, com seletor de modalidade, três números e gráfico de 12 semanas, e o card Sequência, com a chama e a grade do mês.
- **Atividades:** lista com miniatura, título, tipo, data e números principais.
- **Medalhas:** progresso geral, próxima medalha e grade de três colunas. A conquistada abre com "Compartilhar no feed". A bloqueada aparece cinza, mostra quanto falta e tem o botão "Bora buscar".

**Proposta:** no perfil de outra pessoa, os botões viram Seguir e Compartilhar, e o cartão de sincronização não aparece.

**Estado atual (22/12/2026):** cabeçalho, Resumo, Atividades, Editar perfil e Configurações estão prontos. Falta:
- **Medalhas:** a aba existe, mas ainda avisa que chega em breve.
- **Miniatura da atividade:** por enquanto é o ícone da modalidade na cor dela. O mapa da corrida entra com a importação da saúde.
- **Detalhe da atividade:** mostra números, séries e movimentos, e permite apagar. Editar e ver splits ficam para depois.
- **Nome de usuário e foto:** entram junto com seguir pessoas e com as fotos do feed.
- **Cartão de saúde:** convida a conectar; só vai dizer "Sincronizado" quando a conexão existir.
- **Compartilhar perfil:** envia um texto. O link chega quando o perfil puder ser aberto por outra pessoa. No navegador que não sabe compartilhar, o botão some.

**Nome público:** o nome do onboarding é privado. O perfil público só é criado quando a pessoa salva em Editar perfil, com o primeiro nome como sugestão.

### Treinos
Cada esporte tem a sua área, com a sua cor: Academia roxa, Corrida azul, Crossfit vermelha e Casa verde. Título, luz do alto da tela, cartões, gráficos, a aba Treinos acesa na barra e o botão de Novo post ficam nessa cor. Ao sair da área, o botão volta ao verde.

**Tipo de treino.** O botão no alto da área escurece a tela e abre um leque: os quatro esportes descem em cascata, cada um com nome, ícone e cor, e o aberto tem um anel branco. Só há esportes ali: refeição e progresso ficam no Novo post. Fecha fora dele ou com o voltar do celular. O aparelho lembra o último esporte aberto, e a aba Treinos leva a ele.

| Área | O que tem |
|---|---|
| Academia | Treino ao vivo, corpo, fichas, tempo de treino, evolução por exercício, biblioteca |
| Corrida | Aviso de que vem da saúde do celular, corpo, semana e gráfico de 12 semanas |
| Crossfit | Registrar WOD, corpo, semana e gráfico de 12 semanas, biblioteca |
| Casa | Registrar treino, corpo, semana e gráfico de 12 semanas, biblioteca |

Todas terminam com os três últimos treinos daquele esporte. Corrida não se registra à mão na versão 1: ela vem da saúde do celular.

**Corpo.** O desenho, de frente e de costas, mostra os últimos 7 dias, contando hoje. Em cada área, só os treinos daquele esporte pintam o corpo, na cor dele.

| Modalidade | O que pinta | Cor cheia com |
|---|---|---|
| Academia | O músculo principal conta 1 por série; os que ajudam, metade | 12 séries |
| Corrida | Quadríceps, posterior da coxa e panturrilhas; glúteos contam metade | 12 km |
| Crossfit e Casa | Uma vez por treino, pelos movimentos informados | 2 treinos |

- Os valores de cor cheia são medidas do desenho, não uma meta nem uma recomendação de treino.
- Exercício com nome fora do catálogo não pinta o corpo, mas conta no resto.
- Tocar num músculo mostra o que foi feito e leva aos exercícios dele.

**Tempo de treino.** Na área de Academia: barras dos últimos 7 dias, na cor dela, com a diferença para os 7 dias anteriores.

**Biblioteca de exercícios.** 62 movimentos (40 de academia e 22 funcionais), com busca por nome, músculo no corpo e equipamento. A página do exercício tem o boneco fazendo o movimento, o músculo principal, os que ajudam, o equipamento e a evolução da pessoa. Os desenhos são próprios. O boneco mostra a ideia do movimento e não substitui a orientação de um profissional. O catálogo e os movimentos precisam da revisão de um profissional de educação física antes do lançamento.

**Treino ao vivo.** É o que abre em "Treinar agora", na área de Academia. O registro à mão continua disponível dentro dele, para quem já treinou.

- **Montagem:** a pessoa repete o último treino de academia ou escolhe os exercícios pelo boneco, com busca por nome, músculo ou equipamento. Cada um começa com as séries, a carga e as repetições da última vez. Sem histórico, começa em 3 séries de 10, com a barra vazia (20 kg), 5 kg ou só o peso do corpo. São pontos de partida da régua, não recomendação de carga.
- **Durante:** um exercício por vez, com o boneco, a última vez, as séries e duas réguas, de carga e de repetições. Na barra, o desenho monta as anilhas de cada lado, contando uma barra de 20 kg. "Fechei a série" marca o que está nas réguas. Dá para desfazer, fazer série extra, trocar a ordem e incluir exercício no meio.
- **Descanso:** começa sozinho, com 60 segundos. A tela enche de roxo e esvazia com o tempo. Ajustar em 15 segundos vale para os próximos descansos. O celular vibra no fim, com o app aberto.
- **Recorde:** aparece na hora em que a carga passa de todas as anteriores naquele exercício. A primeira vez no exercício não conta.
- **Fim:** o corpo ganha a cor do que foi feito, com volume, tempo, séries e recordes. Nada é salvo antes de a pessoa tocar em Salvar treino. A duração vai do começo até a última série, com limite de 10 horas.
- **Interrupção:** o treino fica guardado no aparelho a cada passo. Fechar o app e voltar continua de onde parou. A tela não apaga durante o treino.

**Fichas.** Cada ficha é uma pasta em neon com letra, nome e exercícios. É por ela que a pessoa separa a academia em A, B e C.

- **Próxima da vez:** vem primeiro e fica acesa, com "Próxima" escrito. É a que segue a última feita, na ordem das letras, e depois da última volta para a primeira. Treino sem ficha não muda a vez. A pessoa pode treinar qualquer uma.
- **Letras:** de A a G, até sete fichas. Uma ficha nova ocupa a primeira letra livre. Apagar a A não muda o nome da B.
- **Criar e editar:** nome, até 20 exercícios, séries (1 a 12), repetições (1 a 100) e ordem. Os exercícios são escolhidos pelo boneco ou vêm do último treino. Sem nome, a ficha recebe o dos músculos. O que não foi salvo fica guardado no aparelho.
- **Abrir:** a pasta tomba e os três primeiros exercícios saem em leque. A lista mostra séries, repetições e a maior carga da última vez.
- **Treinar:** começa o treino ao vivo com as séries e repetições da ficha. A carga não fica na ficha: vem da última vez. Se houver outro treino aberto, ele só é apagado com confirmação.
- **Apagar:** pede confirmação. Os treinos feitos com ela continuam no histórico.
- O app não sugere fichas prontas: isso precisa de um profissional de educação física.

**Evolução por exercício.** Conta os treinos de academia. A área de Academia mostra os exercícios treinados há menos tempo, com o melhor número do último treino e quanto ele mudou. Tocar abre a página do exercício, que também abre pela ficha, pelo treino ao vivo e pelo detalhe da atividade.

- **Gráfico:** um ponto por treino, nos últimos 12, com linha em neon. Tocar num ponto mostra o dia e a série. O eixo não começa em zero e traz os valores escritos.
- **Medidas:** carga (a maior do treino), 1RM estimado e volume (soma de carga × repetições). Exercício feito sempre sem carga mostra repetições: a maior série e o total do treino.
- **1RM estimado:** fórmula de Epley, carga × (1 + repetições ÷ 30), arredondada de meio em meio quilo, só com séries de até 12 repetições. A tela avisa que é uma conta, não um teste nem uma carga para tentar sem ajuda.
- **Recorde:** passar de tudo o que veio antes naquela medida. A primeira vez e o empate não contam. No gráfico, o ponto é branco, com legenda.
- **Seus melhores:** o maior número de cada medida, com o dia.
- **Últimos treinos:** as séries de cada dia, com barra proporcional a carga × repetições. O dia abre o treino.
- Exercício escrito pela pessoa também tem evolução, sem desenho.

**Registro**

| Modalidade | O que a pessoa informa |
|---|---|
| Todas | Nome (opcional), dia (hoje até 6 dias atrás) e duração |
| Academia | Exercícios e, em cada um, séries com repetições e carga. Carga vazia é peso do corpo |
| Crossfit | Formato, movimentos com o total de repetições, resultado, RX ou adaptado e se foi recorde |
| Casa | Exercícios com o total de repetições e calorias, se souber |

- **Sugestões:** ao digitar um exercício, aparecem primeiro os que a pessoa já usou e depois os da biblioteca, cada um com o boneco fazendo o movimento. Vale digitar o músculo ou o equipamento. O exercício escolhido mostra o boneco, e o toque nele abre a página do exercício.
- **Rascunho:** fica guardado no aparelho até salvar ou limpar, um por modalidade.
- **Falha ao salvar:** o treino continua na tela. Salvar de novo grava no mesmo registro, sem duplicar.

### Evolução
É o destino de "Ver todo o seu progresso". A pessoa escolhe 4 semanas, 12 semanas ou 12 meses no alto, e a tela toda muda. Não repete o Resumo (semana e sequência) nem a área de treino (um esporte por vez).

- **Períodos:** semanas de segunda a domingo e meses do calendário, sempre contando os atuais.
- **Cauda do camaleão:** o neon da tela. Cada pedaço é um dia (4 semanas) ou uma semana (os outros), do centro para fora, e hoje é a ponta. Acende na cor da modalidade com mais tempo de treino; sem treino, fica em vidro. Embaixo, quantos têm treino e quantas atividades de cada modalidade.
- **Quanto você treinou:** barras por semana ou por mês, empilhadas por modalidade, em horas. Escolher uma modalidade troca para a medida dela: km, toneladas, WODs ou minutos. Tocar numa barra mostra os números dela. A média por semana conta a partir do primeiro treino da pessoa.
- **Agora e antes:** dias com treino, tempo e a medida de cada modalidade, ao lado do período anterior. O anterior para no mesmo dia da semana (ou do ano) que hoje, para a semana pela metade não ser comparada com uma inteira. Só aparece quando o histórico cobre os dois períodos; antes disso, a tela diz quanto falta.
- **Recordes:** maior carga de cada exercício (ou repetições, sem carga), corrida mais longa e WOD marcado como recorde, se batidos no período. Mostra o ganho sobre a marca de antes. A primeira vez não conta. A conta é feita na hora, como na página do exercício.
- **Músculos na academia:** em quantas séries cada músculo trabalhou, como principal ou ajudando, no corpo e em barras. Diz também quais ficaram sem série. É um retrato do que foi feito, não uma recomendação.
- **Peso:** último cartão, com o aviso "Só você vê". Em 4 semanas, um ponto por dia registrado; em 12 semanas e 12 meses, a média da semana ou do mês. A escala mostra pelo menos 3 kg, para uma variação pequena não parecer uma queda. Sem cor de bom ou ruim. Aparece também para quem ainda não treinou.
- **Sem treino:** a mesma cauda, apagada, com o caminho para a área de treino.
- **Fica para depois:** medidas do corpo, meta de peso no gráfico, e passos, sono e peso da balança, que dependem da conexão de saúde.

### Peso
Aberta em "Registrar peso", na Evolução.

- **Autorização:** quem pulou os dados do corpo ao criar a conta autoriza aqui, antes de qualquer número. Sem autorização, nada é pedido nem guardado.
- **Registro:** um por dia, de hoje até 6 dias atrás, digitando ou na régua, de 0,1 em 0,1, na unidade escolhida no onboarding. A régua começa no último peso. Aceita de 35 a 250 kg.
- **Seus registros:** cada um com a diferença para o anterior. Tocar corrige, mesmo os antigos; a lixeira pede confirmação e apaga. O peso informado ao criar a conta é o primeiro da lista e também pode ser apagado.

### Conexões de saúde
Mostra a fonte conectada e seis grupos de dados: Treinos, Distância e rotas, Frequência cardíaca, Passos e energia ativa, Peso e medidas, Sono. Os dois últimos começam desligados.

Dois ajustes em relação ao protótipo:
- O seletor iPhone / Android some. O app mostra só o sistema do próprio celular.
- No iPhone, a chave liga e desliga o uso do dado no Fitmeleon, e não a permissão. A Apple não informa ao app se a leitura foi negada. Sem dados recebidos, o texto deve ser "Nenhum dado recebido", com atalho para o app Saúde.

### Telas que faltam desenhar
- Dieta: registrar refeição e macros
- Comentários, notificações e splits no detalhe da atividade
- Editar perfil, configurações, denunciar e bloquear
- Estados de carregando, vazio, sem internet e erro

## 4. Regras de funcionamento

As medidas do gráfico e os critérios das medalhas vêm do protótipo. As outras regras desta seção são **Proposta**.

### Esta semana e gráfico
A semana vai de segunda a domingo, no fuso da pessoa. O gráfico tem 12 pontos, e o último é a semana atual.

| Modalidade | Três números | Medida do gráfico |
|---|---|---|
| Corrida | Distância, tempo, elevação | km |
| Academia | Volume, tempo, séries | toneladas |
| Crossfit | WODs, tempo, recordes | WODs |
| Casa | Treinos, tempo, calorias | minutos |

Volume é a soma de repetições × carga de todas as séries.

**Recorde de carga (Proposta):** vale quando a carga passa a maior já registrada naquele exercício em treinos anteriores. Só a série mais pesada do treino leva o selo, e a primeira vez no exercício não conta. No crossfit, a própria pessoa marca o recorde. O selo é decidido ao salvar: apagar um treino antigo não refaz os selos dos outros.

### Sequência
- **Semanas seguidas:** o número da chama. Uma semana conta com pelo menos 1 treino. A semana atual só quebra a sequência quando termina sem treino.
- **Dias seguidos e recorde:** o texto menor. O dia de hoje sem treino ainda não quebra a contagem.
- **Refeição não conta** para a sequência.
- **Onde é calculado:** por enquanto no aparelho, a partir das 1.000 atividades mais recentes da própria pessoa. Os totais vistos por outras pessoas e as medalhas serão do servidor (etapa 4).
- **Grade do mês:** cada dia recebe a cor do treino. Com dois treinos no dia, vale o mais longo. Hoje tem borda branca.

### Feed
- **Seguindo:** posts de quem a pessoa segue, do mais novo ao mais antigo.
- **Para você:** posts públicos dos últimos 7 dias, ordenados por modalidades em comum, curtidas, comentários e novidade. Uma fórmula simples basta no começo.
- Pessoas bloqueadas somem dos dois lados.

### Atividades importadas
- Nada importado é publicado sozinho. A pessoa sempre toca em Postar.
- Dois registros da mesma modalidade com horários sobrepostos são a mesma atividade. Fica o que tem percurso e mais dados.

### Medalhas

| Medalha | Critério | Metal |
|---|---|---|
| Primeiro Km | Correr 1 km | Bronze |
| Língua Rápida | Correr 5 km de uma vez | Prata |
| 10K na Pele | Correr 10 km de uma vez | Ouro |
| Meia Camaleão | Correr 21 km de uma vez | Platina |
| Primeira Anilha | 1º treino de academia | Bronze |
| Tonelada | 1.000 kg de volume num treino | Ouro |
| Primeiro WOD | 1º treino de crossfit | Bronze |
| Cem Burpees | 100 burpees num treino | Prata |
| Sala Vira Box | 1º treino em casa | Bronze |
| Prato Colorido | 7 refeições registradas | Prata |
| Sete Dias Verdes | 7 dias seguidos treinando | Prata |
| Camaleão Completo | Corrida, academia, crossfit e casa na mesma semana | Platina |

- O servidor confere as medalhas a cada atividade nova. Cada medalha é ganha uma vez, com a data da atividade.
- Medalha ganha não é retirada se a atividade for apagada.
- A próxima medalha é a bloqueada com maior porcentagem concluída.
- Cem Burpees depende de registro manual, porque os apps de saúde não contam burpees.

## 5. Identidade visual

O tema escuro é o padrão, e a cor sempre indica a modalidade. O verde também é a cor das ações gerais, como o botão de Novo post e a aba ativa.

| Uso | Cor |
|---|---|
| Casa e ações gerais | `#3ecb74` |
| Corrida | `#3d8bff` |
| Crossfit | `#ff5140` |
| Academia | `#a071ff` |
| Dieta e refeição | `#ff9d2e` |
| Progresso | `#ffffff` |
| Fundo | `#0b0c0d` |
| Cartão | `#16181a` |
| Borda do cartão | `#2a2d30` |
| Linha divisória | `#22252a` |
| Texto secundário | `#a4a9ae` |
| Verde do logo | `#1fa85a` |
| Tubo apagado, só desenho | `#2b2f35` |
| Contorno de controle desligado | `#6b727b` |

- **Fontes:** Space Grotesk em títulos e números, Inter no resto. Caveat Brush, à mão, só no onboarding e nos carimbos de conquista. A Fitmeleon Traço foi feita para o login e não entra nas telas do v4.
- **Texto sobre cor:** `#0b0c0d` nos botões coloridos.
- **Área de toque:** no mínimo 44 × 44.
- **Barra inferior:** cápsula flutuante com cinco abas, ícone e nome, 64 de altura e 16 de margem lateral. Usa Liquid Glass no iPhone (iOS 26 ou superior); no Android 12 ou superior, no iPhone mais antigo e no navegador, desfoque com fundo escuro translúcido e um fio de luz na borda; no Android 11 ou anterior, só o fundo translúcido. A aba ativa acende, ícone e nome.
- **Cor do dia:** a aba ativa tem a cor do último treino de hoje. Sem treino, verde. Os botões de ação continuam verdes, menos na área de um esporte: lá a aba Treinos e o botão de Novo post ficam da cor dele.

### Neon

O app é um letreiro apagado, e quem acende é a pessoa. Todo elemento importante tem dois estados: **vidro apagado** e **gás aceso**, na cor da modalidade.

- O que acende o tubo é um dado real: um passo, uma série, um treino, uma refeição.
- Um neon grande por tela. O resto é cartão escuro e texto branco.
- Neon é título curto, contorno, número do momento e conquista. Texto de leitura, lista, formulário e aviso são sempre chapados.
- Tela vazia é o mesmo desenho, apagado, com uma frase que diz como acender.
- Cor nunca vem sozinha: sempre com ícone ou nome.
- As peças ficam em `src/components/neon`. Todas aparecem na **Vitrine** (Configurações, só no desenvolvimento), acesas, apagadas e sem movimento.

### Movimento

| Momento | Comportamento |
|---|---|
| Início recolhe e volta | Topo, cápsula e botão de Novo post se movem juntos em 320 ms. Virar no meio do caminho continua de onde está |
| Novo post nas outras abas | Some em 180 ms e volta com mola |
| Leque de esportes | Os esportes descem com 45 ms de diferença, com mola |
| + aberto | Gira 135° e passa pelas cinco cores em 2,4 s, em ciclo |
| Opções do menu | Entram com 45 ms de diferença, 450 ms cada |
| Novo post | Sobe de baixo em 420 ms |
| Tubo ligando | Acende, falha duas vezes e firma, em 0,4 s. Nunca em ciclo |
| Linha que se desenha | 800 ms |
| Toque em botão ou cartão | Afunda 4% em 90 ms, volta com mola e vibra de leve |
| Pasta | A frente tomba 62°, com mola, e a luz sai de dentro |
| Barrinha das abas de texto | Desliza em 320 ms |
| Medalha aberta | Gira no eixo vertical em 700 ms |
| Gráfico | A linha se desenha em 1 s quando aparece na tela, e a semana atual ganha destaque. Ao trocar a modalidade, 550 ms |
| Sequência | O número sobe de 0 em 900 ms e os dias surgem em cascata |
| Troca de aba | Uma tela se dissolve na outra |

Os tempos ficam em `src/theme/motion.ts`. A animação nunca faz a pessoa esperar. O app tem três vibrações: toque, seleção e sucesso.

Com "Reduzir movimento" ligado no celular, os tubos já aparecem acesos e as animações são trocadas por transições simples.

## 6. Dados (Cloud Firestore) — Proposta

A atividade é separada do post: ela existe no perfil mesmo sem ser publicada, e um post pode não ter atividade. O Firestore guarda documentos em coleções, sem junções; por isso o post leva uma cópia dos números que mostra.

| Coleção | Guarda | Quem lê | Quem escreve |
|---|---|---|---|
| `users/{uid}` | nome de usuário, nome, bio, foto, fuso, conta privada, contadores, visibilidade padrão dos posts | todos (perfil público) | o dono |
| `users/{uid}/activities/{id}` | modalidade, título, início, duração, origem, código externo, calorias, batimento médio, `run` (distância, ritmo, elevação, splits), `sets` (exercício, ordem, repetições, carga, recorde), `wod` (nome, formato, resultado, RX ou adaptado, recorde), `moves` (movimentos do WOD ou do treino em casa, com o total de repetições), id da ficha usada, id do post se publicada | o dono | o dono e o servidor |
| `users/{uid}/activities/{id}/route/full` | percurso completo | o dono | o dono |
| `users/{uid}/plans/{id}` | ficha de treino: letra (A a G), nome, modalidade, exercícios (nome, séries, repetições), datas | o dono | o dono |
| `users/{uid}/meals/{id}` | tipo, horário, kcal, proteína, carbo, gordura | o dono | o dono |
| `users/{uid}/stats/current` | sequência, dias seguidos, recorde, totais das 12 semanas | o dono e quem pode ver o perfil | só o servidor |
| `users/{uid}/medalsEarned/{medalId}` | data e atividade que gerou | todos | só o servidor |
| `users/{uid}/healthConnections/{fonte}` | fonte, dados ligados, última sincronização | o dono | o dono |
| `users/{uid}/private/onboarding` | nome completo, nascimento, sexo, origem, objetivo, modalidades, experiência, músculos, rotina, lugar, dia a dia, refeições, estilo, restrições, lembretes | o dono | o dono |
| `users/{uid}/weights/{aaaa-mm-dd}` | peso em kg, origem, data da gravação. Só pode ser gravado se `private/body` existir | o dono | o dono |
| `users/{uid}/private/body` | silhueta, altura, peso do começo, unidade, meta, ritmo, alergias. Só existe com o consentimento `dados_corpo`. Quem autoriza depois começa só com a unidade | o dono | o dono |
| `users/{uid}/consents/{id}` | finalidade (termos, privacidade, maior_de_18, dados_corpo, saude com as categorias), versão do texto, data, retirada | o dono | o dono (sem apagar) |
| `users/{uid}/feed/{postId}` | linha do tempo de Seguindo | o dono | só o servidor |
| `follows/{seguidor_seguido}` | quem segue, quem é seguido, estado do pedido | os dois | o seguidor cria; o seguido aceita |
| `posts/{id}` | autor (cópia de nome e foto), tipo, texto, local, quem pode ver, cópia da atividade ou refeição anexada (sem batimento), mídias, percurso público cortado, curtidas, comentários, data | conforme a visibilidade | o autor; o servidor atualiza contadores e percurso |
| `posts/{id}/likes/{uid}` | data | quem vê o post | a própria pessoa |
| `posts/{id}/comments/{id}` | autor, texto, data | quem vê o post | o autor do comentário |
| `exercises/{id}` | nome, grupo muscular, modalidade | todos | ninguém pelo app |
| `medals/{id}` | nome, critério, metal, cor, imagem (lista fixa de 12) | todos | ninguém pelo app |
| `blocks/{quem_bloqueado}` | quem bloqueou e quem | quem bloqueou | quem bloqueou |
| `reports/{id}` | quem, contra quem ou qual post, motivo, situação | ninguém pelo app | quem denuncia cria |

- Peso em kg, distância em metros e tempo em segundos. A formatação fica no app.
- Horários em UTC, com o fuso do perfil para calcular semana e sequência.
- O id da atividade importada é `origem_códigoExterno`, para a mesma atividade não entrar duas vezes.
- Sequência, totais semanais e medalhas são calculados no servidor (Cloud Functions) a partir das atividades.
- "Seguindo" usa uma linha do tempo por pessoa (`users/{uid}/feed`), preenchida pelo servidor quando alguém publica. "Para você" consulta os posts públicos dos últimos 7 dias.
- Peso, sono e batimentos nunca saem da área privada da pessoa e não são copiados para posts.

## 7. Integrações

Apple Saúde e Health Connect entram na versão 1. O Garmin direto vem depois, porque depende de aprovação.

| Fonte | O que traz | Limite que afeta o app |
|---|---|---|
| Apple Saúde | Treinos, percurso, batimentos, passos, energia, peso, sono | O percurso pode chegar depois do treino, então o app precisa atualizar o mapa mais tarde |
| Health Connect | Os mesmos grupos, incluindo o que o Samsung Health envia | Só 30 dias de histórico, a menos que a pessoa dê uma permissão extra |
| Garmin, versão 1 | Treino e batimentos, pela saúde do celular | O Garmin não envia o percurso ao Apple Saúde. A corrida entra sem mapa |
| Garmin, depois | Atividade completa, e o treino do dia enviado ao relógio | Exige cadastro como empresa |

- **Mapa da corrida no Android:** o percurso gravado por outro app pede autorização da pessoa e não pode ser lido em segundo plano. A corrida entra sem mapa, com o botão "Mostrar percurso". O toque abre a autorização.
- **Garmin:** o programa de desenvolvedores reabriu em outubro de 2026. O nível Starter inclui as APIs de atividades e de treinos, sem histórico e com número limitado de usuários. O pedido exige site público e política de privacidade.
- **Mapas reais:** no feed, imagem estática do Mapbox no estilo escuro, com o percurso em `#3d8bff`. No detalhe, mapa interativo com splits. O nome do local vem do ponto de partida, por exemplo "Parque Ibirapuera, São Paulo".
- **Bibliotecas:** `@kingstinct/react-native-healthkit` 16 no iPhone e `react-native-health-connect` 5.2 no Android (a 6.0 exige React Native 0.89, e o Expo SDK 58 usa o 0.88). As duas já trazem leitura de percurso. Falta provar em aparelhos reais: é a primeira tarefa técnica, com o roteiro em `docs/prova-saude.md`.

## 8. Tecnologia

Um código só para iPhone e Android, com Expo e React Native, e o Firebase no servidor.

```
Celular: Saúde do sistema (Apple Saúde, Health Connect) → App Fitmeleon (Expo) ← Mapbox
                                     ↕ cada pessoa só lê o que pode ver (Security Rules)
Firebase, região São Paulo: Authentication · Firestore · Storage (fotos e vídeos) · Cloud Functions (medalhas, sequência, linha do tempo, percurso público, avisos)
                                     → Expo Push (avisos no celular)
Garmin Connect: depois da versão 1
```

| Parte | Escolha | Motivo |
|---|---|---|
| App | Expo SDK 58, TypeScript, Expo Router | Versão estável hoje (58.1). O SDK 59 está em beta |
| Animações | Reanimated e Gesture Handler | O Início que se recolhe e o gráfico que se desenha |
| Neon | `@shopify/react-native-skia` nos tubos; sombra nativa em cartões e pastas | O brilho é desfocado pela placa de vídeo. A sombra nativa é mais leve onde a forma é um retângulo |
| Vibração | `expo-haptics` | Toque com resposta, nos dois sistemas |
| Liquid Glass | `expo-glass-effect` | Funciona no iOS 26 ou superior. Nos outros, fundo translúcido com desfoque |
| Barra inferior | Barra própria sobre o Expo Router | A barra nativa segue o visual do sistema, e não a pílula do v4 |
| Servidor | Firebase (SDK JavaScript no app) | Decisão do cliente. Reúne contas, banco, arquivos e funções, com região em São Paulo |
| Mapa | Mapbox | Imagem estática no feed e mapa interativo só no detalhe |
| Avisos | Expo Push | Um caminho só para os dois sistemas |

O app precisa de uma versão de desenvolvimento própria desde o primeiro dia, porque as bibliotecas de saúde não funcionam no Expo Go.

### Custo inicial dos serviços

| Serviço | Grátis até | Observação |
|---|---|---|
| Firebase, plano Spark | Firestore com 1 GiB, 50 mil leituras e 20 mil gravações por dia; Authentication | Cloud Functions e novos buckets do Storage exigem o plano Blaze (paga pelo uso, com cota grátis). Conferir valores na página de preços do Firebase antes de ativar |
| Mapbox no app | 25 mil usuários por mês | US$ 4 por mil usuários |
| Mapbox, imagem estática | 50 mil imagens por mês | US$ 1 por mil imagens |

## 9. Privacidade e lojas

Dado de saúde é dado sensível na LGPD. O consentimento precisa ser específico e destacado, separado dos termos de uso.

| Exigência | Origem | No app |
|---|---|---|
| Filtro de conteúdo, denúncia, bloqueio e contato | Apple 1.2 | Menu "…" de cada post e perfil |
| Excluir a conta dentro do app | Apple 5.1.1 | Configurações |
| Não usar dado de saúde em anúncios | Apple 5.1.3 e Google | Nenhuma ferramenta de anúncio recebe esses dados |
| Não publicar dado de saúde sem consentimento | Google | Importar nunca publica |
| Justificar cada dado do Health Connect | Google | Pedir só o que uma tela usa |
| Outro login que proteja o e-mail, se houver Google | Apple 4.8 | Incluir Entrar com a Apple quando o login voltar |
| 12 pessoas testando por 14 dias seguidos | Google Play | Vale para conta pessoal nova. Juntar os testadores antes do lançamento |

**Aceite dos termos:** depois de criar a conta, por e-mail ou Google, a pessoa aceita os Termos de Uso, confirma que leu a Política de Privacidade e declara ter 18 anos ou mais. Sem isso, o app não abre. O registro fica em `users/{uid}/consents`, com a versão do texto e a data, e uma versão nova pede novo aceite. Os textos ficam em `src/legal/documents.ts` e abrem também pelo Perfil. O consentimento de saúde é pedido à parte, ao conectar.

**Dados do corpo:** o consentimento é pedido no onboarding, antes das perguntas, e pode ser recusado sem perder o acesso ao app. Fica registrado em `consents` quando a conta é criada.

Regras de segurança (**Proposta**):
- O mapa público esconde os primeiros e os últimos 200 m do percurso, para não revelar onde a pessoa mora. O corte é feito no servidor (Cloud Function).
- As regras de acesso ficam nas Security Rules do Firestore e do Storage, e não só no app.
- Fotos perdem os dados de localização antes de subir.
- A idade mínima é 18 anos na versão 1. A LGPD tem regras próprias para crianças e adolescentes.
- Peso, sono e batimentos são sempre privados.

A alimentação fica em registro e orientação geral, sem dieta individual. Conteúdo de treino e dieta deve ser validado por profissionais com CREF e CRN. Um advogado deve revisar os termos antes do lançamento.

## 10. Ordem de construção

Cada etapa termina com algo que funciona no celular. A ordem coloca o maior risco técnico, o percurso vindo da saúde, logo no início.

1. **Base e prova da saúde.** Projeto, cores, fontes, barra inferior, banco e acesso de teste. Um protótipo lê uma corrida com percurso.
   - Pronto quando: uma corrida real aparece com mapa num iPhone e num Android.
2. **Perfil e atividades.** Perfil, lista de atividades, importação e registro manual de séries, WOD, casa e refeição.
   - Pronto quando: um treino registrado aparece na lista sem duplicar.
3. **Feed e Novo post.** Seis tipos de post, menu do +, fotos, curtir, comentar, seguir e as abas Para você e Seguindo.
   - Pronto quando: duas contas conseguem postar, seguir uma à outra e comentar.
4. **Resumo e medalhas.** Esta semana, gráfico de 12 semanas, sequência com chama e as 12 medalhas 3D.
   - Pronto quando: correr 5 km libera Língua Rápida e o gráfico bate com as atividades.
5. **Explorar e segurança.** Busca, sugestões, denúncia, bloqueio, exclusão de conta, consentimentos e avisos.
   - Pronto quando: todas as linhas da tabela de Privacidade e lojas estão atendidas.
6. **Login e teste fechado.** Incluir Google e Apple no celular e distribuir para os primeiros testadores.
   - Pronto quando: 12 pessoas usaram o app por 14 dias e os erros graves foram corrigidos.

Depois da versão 1: gravar corrida ao vivo, Garmin direto, desafios, plano semanal, Premium e, se fizer sentido, o personal.

## 11. Arquivos do projeto

| Material | Onde está |
|---|---|
| Telas editáveis | Canvas do app: Início, Perfil e Conexões de saúde |
| Vídeo de referência | Fitmeleon app v4.mp4 |
| Chama e medalhas 3D | Fitmeleon app v5.mp4 |
| Menu e tela do Novo post | Fitmeleon app v2.mp4 |
| 12 medalhas em PNG, 800 × 1100 | Fitmeleon medalhas v2.zip |
| Logos e ícones por modalidade, em SVG e PNG | Fitmeleon logos v4.zip |

Preços, limites e regras das lojas foram consultados em dezembro de 2026.
