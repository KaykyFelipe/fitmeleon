# Fitmeleon — especificação da versão 1

Baseada em "Fitmeleon: documentação para desenvolvimento" (Diego, 22/12/2026), com as decisões de `docs/decisoes.md` aplicadas e o servidor trocado de Supabase para Firebase.

O Fitmeleon é um app de treino e dieta com feed social, em que cada modalidade tem a sua cor. A versão 1 constrói o que aparece no vídeo v4: feed, novo post, perfil, medalhas e conexão com a saúde do celular. A referência visual é o v4, com duas trocas pedidas depois dele: chama no lugar da folha na sequência e medalhas 3D de metal. O canvas já mostra a chama e as medalhas 3D, então ele é mais atual que o vídeo v4.

O que está marcado como **Proposta** preenche algo que o protótipo não define e pode ser mudado.

## 1. Escopo

Público inicial: quem já treina e combina modalidades (corrida, musculação, crossfit e treino em casa).

| Área | Entra na versão 1 | Fica para depois |
|---|---|---|
| Feed | Para você, Seguindo, Explorar, curtir, comentar, compartilhar | Clubes, mensagens diretas |
| Publicar | Post normal e sete tipos com assunto (treinos, refeição e progresso), com texto, foto ou vídeo e local; editar a foto e o vídeo antes de postar | Música no vídeo, gravar vídeo dentro do app |
| Compartilhar treino | Imagem do treino em oito modelos, sem fundo ou em cima da própria foto, para postar em qualquer rede | Tamanho 4:5 do feed do Instagram, envio direto para os Stories |
| Registrar | Séries e cargas, WOD, treino em casa e refeição, em telas simples; dieta com refeições, água, código de barras e foto do prato | Plano semanal adaptativo |
| Corrida | Gravar corrida, caminhada, pedalada e trilha pelo GPS do celular e importar do celular ou do relógio, com percurso no mapa | Corrida guiada pela ficha |
| Perfil | Posts, resumo, atividades, medalhas, seguidores e seguindo; perfil das outras pessoas | |
| Evolução | Painel por período: tempo e dias de treino, medida de cada esporte, comparação, recordes, músculos e registro de peso à mão | Medidas do corpo, meta de peso no gráfico, passos, sono |
| Saúde | Apple Saúde no iPhone e contador de passos do celular no Android | Health Connect, Garmin direto, envio de treino para o relógio |
| Conta | Boas-vindas, perguntas iniciais (onboarding), criar conta e entrar com e-mail e senha, recuperar e trocar a senha, Google no Android e no navegador, Google e Apple no iPhone | Montar o treino a partir das respostas |
| Negócio | Tudo grátis | Premium e personal de verdade |

O personal de verdade é só uma ideia por enquanto. O modelo de dados não depende dele.

## 2. Mapa do app

Antes do login: **Boas-vindas** → Começar (perguntas iniciais, seção 2.1) ou Já tenho conta (Entrar) → Aceite dos termos → abas.

- **Recuperar a conta:** em Entrar, **Esqueci minha senha** leva o e-mail já digitado para a tela Recupere sua conta, que manda um link. A página do link é a do Firebase, em português, e é nela que a senha nova é criada. O app responde sempre "Se houver uma conta com…", para ninguém descobrir quem usa o Fitmeleon. Dá para pedir outro link depois de 60 segundos.
- **Trocar a senha:** em Configurações, na seção **Conta**. Pede a senha atual, a nova e a nova de novo. Os outros aparelhos saem da conta. Quem não lembra a atual recebe o link. Para quem só entra com o Google ou a Apple, a linha se chama **Criar senha** e também usa o link. A conta e os treinos continuam os mesmos.
- **Continuar com o Google:** no Android, abre a janela de contas do próprio celular. No iPhone, a página do Google numa janela segura do sistema. O app não vê a senha do Google.
- **Continuar com a Apple:** só no iPhone, com o rosto ou a digital. O app pede só o e-mail, e a pessoa pode escondê-lo. Para entrar depois em um Android, ela cria uma senha em Configurações.
- **Botão só onde funciona:** sem a configuração no `.env`, ou num app instalado antes desta versão, o botão não aparece. Desistir no meio não mostra erro.
- **Mesmo e-mail nos dois jeitos:** é uma conta só. Se a pessoa criou com senha e depois entra com o Google sem nunca ter confirmado o e-mail, o Firebase apaga a senha, por segurança, e fica só o Google. Aí vale o Criar senha.

Na barra inferior: **Início, Treinos, Dieta, Evolução e Perfil**. O botão de **Novo post** flutua no canto direito, acima da barra, menos em Treinos, na Dieta e na Evolução. Treinos abre uma página com os quatro tipos, **Musculação, Corrida, Crossfit e Casa**, e o botão **Mais esportes**. Explorar é a terceira aba do topo do Início.

- **Menu lateral**, pela foto no canto do Início ou deslizando para a direita → Ranking, Sequência, Conexões, Exercícios, Suporte e Configurações.
- **Início** → Feed (Para você, Seguindo, Explorar) → Novo post (normal ou de um tipo, publica e volta ao feed) e post aberto, com comentários.
- **Perfil** → Posts, Resumo, Atividades, Medalhas → Medalha aberta (ganha ou quanto falta) → Configurações, com o Apple Saúde ou o contador do celular (o que o app pode ler).
- **Treinos** → página dos tipos → tela do tipo (dia, números do dia, Minhas fichas, Cards) → ficha aberta → treino ao vivo (Musculação) ou registro (Crossfit e Casa). O botão de quatro pontos, no canto da tela do tipo, volta para a página. A biblioteca de exercícios fica dentro de criar ficha.
- **Evolução**: painel por período → recorde abre a evolução do exercício ou a atividade. Também tem os músculos treinados, o peso e a evolução por exercício.
- **Dieta**: calorias, proteína, carboidrato e gordura do dia, as refeições em pastas, escanear prato ou código de barras e a água. Ver [Dieta](#dieta).

Tamanho de referência das telas: 390 × 844. O canvas tem as medidas exatas.

### 2.1 Perguntas iniciais (onboarding)

Uma pergunta por tela, com animação a cada passagem. O Leon, o camaleão mascote, guia a pessoa, e a tela muda de cor: verde no começo, a cor da última modalidade escolhida e laranja na comida. Quatro aberturas de parte seguem sozinhas depois de uns 3 segundos, ou com um toque.

| Parte | Telas |
|---|---|
| Quem é você? | Nome e sobrenome, nome de usuário, nascimento, sexo, por onde chegou, sequência e medalhas, comunidade |
| Aonde quer chegar? | Objetivo, silhueta (dá para pular), altura (dá para não informar), peso, meta, ritmo, projeção |
| Qual é a sua cor? | Modalidades, experiência, músculos (até 3), dias e tempo de treino, lugar, dia a dia |
| E no prato? | Refeições; estilo, restrições e alergias |
| O seu dia | Fazendo as contas, percurso dos números, resumo, Plus e PRO |
| Final | Lembretes, conexão de saúde, criar conta |

- **Leon:** por enquanto ele aparece só aqui. O nome é provisório. Ele vive por cima das telas e pula de uma para a outra: puxa a roda do ano com a língua, sobe com a barra da altura, mostra o próprio peso na balança antes de perguntar o da pessoa e corre no ritmo escolhido. Nas telas sem lugar para ele, fica pequeno em cima da barra de progresso, anda com ela e dá um pulinho a cada resposta. Com "Reduzir movimento", aparece parado, já no lugar.
- **O seu dia:** depois da comida, o Leon come as respostas ("Fazendo as contas") e pula de número em número: água, proteína, carboidratos, gorduras e calorias. O percurso segue sozinho, e um toque adianta. O resumo mostra os cinco, mais fibras e sono, com o aviso de que é estimativa e a lista das fontes. É grátis para todo mundo. Quem não informou o corpo não vê esta parte.
- **Plus e PRO:** a última tela da parte mostra o principal de cada plano, com **Em breve** e sem preço, e **Ver todas as vantagens** abre a lista inteira. O botão é **Continuar grátis**: nada é cobrado nem vendido ali.
- **Dados do corpo:** não há tela pedindo permissão: as perguntas vêm direto. Como a LGPD pede autorização específica, um aviso curto na silhueta (e na altura, para quem pulou a silhueta) diz que responder autoriza a guardar esses dados e que eles saem do app com a conta, se ela for excluída. **Prefiro não informar**, na altura, tira peso, meta, ritmo, projeção e alergias.
- **Tempo de treino:** uma roda de 10 em 10 minutos, de 10 min a 3 h.
- **Criar conta:** e-mail e senha, Google e, no iPhone, também a Apple. Os botões do Google e da Apple aparecem no celular quando as chaves deles estão no app (`docs/como-rodar.md`, passo 6).
- **Google ou Apple sem conta:** em Entrar, quem ainda não tem conta cai no começo destas perguntas, já conectado, com um aviso. No fim, a última tela mostra o e-mail e só pede **Concluir**. Quem fecha o app no meio volta de onde parou, e voltar na primeira tela sai da conta.
- **Conta salva:** em qualquer jeito de entrar, a conta continua aberta até a pessoa tocar em Sair. O aceite dos termos fica guardado no aparelho, então o app abre também sem internet.
- **Telas que somem:** sem objetivo de peso (Manter, Ainda não sei), não há meta, ritmo nem projeção. Quem só corre não vê a tela de músculos.
- **Segurança:** a meta mínima é o peso do IMC 18,5 para a altura. O ritmo de perda vai até 1% do peso por semana, no máximo 1 kg, ou 0,5 kg com menos de 18 anos; o de ganho, até 0,5 kg. A projeção aparece como estimativa, com o aviso de procurar um profissional.
- **Quem quer emagrecer sem precisar:** com o objetivo Perder gordura, o app compara peso e altura com a faixa saudável. Acima dela, segue normal. Dentro dela, pergunta "Quer mesmo emagrecer?", com Ganhar massa, Manter o peso e Sim. Com o peso já baixo (sem meta possível acima do IMC 18,5), avisa e só oferece ganhar ou manter. Vale também ao trocar o objetivo em Meus dados. O limite de cima é o IMC 25; com 16 e 17 anos, o da [OMS por idade e sexo](https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age) (+1 desvio-padrão).
- **Quem pode ver seu perfil:** a tela vem para todo mundo, com **Privada** já marcada ("Só quem você aceitar vê seus posts") e **Pública** ao lado. Muda em Editar perfil.
- **Onde ficam as respostas:** só no aparelho até a conta ser criada e os termos aceitos. Depois vão para a área privada. Quem entra numa conta que já existe não leva junto as respostas de outra pessoa.
- **Idade:** menores de 16 anos não passam da tela de nascimento. Com 16 ou 17, o responsável precisa saber e concordar: a pessoa confirma isso no aceite, sem e-mail dele.
- **Saúde:** no iPhone, "Conectar o Apple Saúde?"; no Android, "Posso contar seus passos?". A tela diz o que o app vai ler, e o botão abre direto a permissão do celular. O app só começa a ler depois de a conta existir e o consentimento estar registrado.
- **Lembretes:** "Posso te lembrar de comer e beber água?". Aceitar liga as três notificações: refeições, água e novos seguidores. Negar deixa todas desligadas, e dá para ligar em Configurações (seção 3, Notificações no celular).
- As respostas viram os números do dia, no fim das perguntas. Na aba Dieta, eles são as metas dos círculos e da água, e o tamanho das refeições prontas. No treino, ainda não mudam nada.

#### A conta dos números do dia

Há uma conta só, em `src/nutrition/needs.ts`, feita no próprio aparelho, sem internet. **Nenhuma outra parte do app calcula esses números.** A IA, quando existir, recebe o resultado pronto e monta a dieta dentro dele: ela não calcula calorias, macros nem água, e por isso nunca diz um número diferente do que a tela mostra. O servidor da IA usa este mesmo arquivo. Mudar uma regra é mudar aqui, com teste.

| Número | Regra | Fonte |
|---|---|---|
| Gasto em repouso | 10 × peso + 6,25 × altura − 5 × idade, mais 5 (homem) ou menos 161 (mulher). Quem não informa o sexo fica no meio das duas | [Mifflin-St Jeor, 1990](https://pubmed.ncbi.nlm.nih.gov/2305711/) |
| Gasto em repouso, com menos de 18 anos | 17,686 × peso + 658,2 (homem) ou 13,384 × peso + 692,6 (mulher). A meta nunca fica abaixo dele, e a perda vai até 0,5 kg por semana | [FAO/OMS, 2001, tabela 5.2](https://www.fao.org/4/Y5686E/y5686e07.htm); o piso e o ritmo são escolha do app, a confirmar com nutricionista |
| Gasto do dia | Repouso × 1,4 (mais sentado), 1,55 (um pouco de cada) ou 1,7 (em pé ou andando) | Faixas da [FAO, OMS e UNU](https://www.fao.org/4/y5686e/y5686e07.htm); o valor de cada resposta é escolha nossa |
| Treino | O gasto de cada modalidade, igual ao das calorias dos treinos, pelo tempo e pelos dias da semana, dividido por sete | [Compendium 2024](https://pacompendium.com/) |
| Calorias | Gasto mais ou menos o ritmo escolhido × 7.700 ÷ 7. Nunca abaixo de 1.200 (mulher) ou 1.500 (os demais). Se o piso segurar o ritmo, o prazo até a meta aumenta e a tela avisa | Piso da diretriz [AHA/ACC/TOS de 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/) |
| Proteína | 1,6 g por kg para perder, ganhar ou trocar gordura por músculo; 1,4 g para os demais. Soma até 0,4 g conforme as horas de treino (o máximo é com 8 horas por semana). Até 35% das calorias | [ISSN, 2017](https://pubmed.ncbi.nlm.nih.gov/28642676/): 1,4 a 2 g por kg |
| Gorduras | 0,9 g por kg, entre 20% e 35% das calorias | [National Academies](https://nap.nationalacademies.org/catalog/10490) |
| Carboidratos | O que resta das calorias, com pelo menos 130 g. No low-carb, 25% das calorias, e a gordura fica com o resto | [National Academies](https://nap.nationalacademies.org/catalog/10490); o corte do low-carb é escolha nossa |
| Fibras | 14 g a cada 1.000 kcal | [National Academies](https://nap.nationalacademies.org/catalog/10490) |
| Água | Para beber: 2,96 L (homem) ou 2,16 L (mulher), que são 80% da água total de referência, porque o resto vem da comida. Cresce ou encolhe com o gasto em repouso da pessoa, que junta peso, altura, idade e sexo. Mais 500 ml por hora de treino, divididos pela semana. Até 4,5 L | [National Academies, 2004](https://www.nationalacademies.org/news/report-sets-dietary-intake-levels-for-water-salt-and-potassium-to-maintain-health-and-reduce-chronic-disease-risk); a proporção pelo corpo, o suor do treino e o teto são escolhas nossas |
| Sono | 7 a 9 horas; 7 a 8 a partir dos 65 anos | [National Sleep Foundation](https://pubmed.ncbi.nlm.nih.gov/29073412/) |

- Do peso que passa do IMC 30, só um quarto entra na conta de proteína e gordura. Mais peso nunca dá menos proteína.
- A água é arredondada de 100 em 100 ml. O resto muda a cada resposta. **De onde vêm esses números?** abre a conta dela: repouso, rotina, treinos e o ritmo da meta.
- Os números não são guardados: saem das respostas. Mudou o peso, a conta muda junto.
- **Antes do lançamento**, um nutricionista com CRN precisa revisar estas regras.

## 3. Telas

### Início
- **Topo:** a foto da pessoa à esquerda, que abre o menu lateral, logo em neon no centro, o sino à direita, que abre as Notificações e ganha um ponto verde quando há pedido para seguir, e, embaixo, as abas Para você, Seguindo e Explorar em Space Grotesk. O ícone de mensagens fica oculto até existir mensagem direta (**Proposta**).
- **Trocar de página:** tocar no nome ou deslizar para os lados. As três páginas ficam lado a lado e andam com o dedo, e a barrinha verde acompanha. Passando de um terço da tela, ou com um gesto rápido, a troca vale; antes disso, volta. Na última, a página resiste; na primeira, puxar para a direita abre o menu lateral. Cada uma guarda onde a pessoa parou.
- **Ao rolar para baixo:** o topo sobe e some inteiro. Na barra, Perfil, Evolução, Dieta e Treinos correm para a casa e se apagam, nessa ordem, e a cápsula encolhe até virar um botão redondo só com o ícone da casa, no canto esquerdo. O botão de Novo post desce para a mesma linha, no canto direito. Os dois continuam funcionando. Tocar na casa volta ao topo do feed. É igual em todos os aparelhos.
- **Ao rolar para cima:** tudo volta junto, mesmo no meio do feed, sem mudar a posição da página nem a aba escolhida. No iPhone com iOS 26 ou superior, quem encolhe é uma barra de vidro do app, que toma o lugar da barra da Apple e o devolve quando se abre: a da Apple encolhe na hora dela, e o Novo post poderia parar em cima da aba Perfil. No topo, a navegação está sempre inteira. Recolher pede 24 pontos de rolagem e voltar pede 16; o efeito elástico não conta. Só o Início se recolhe.
- **Tocar em Início com o Início aberto** volta ao topo do feed. Já no topo, busca posts novos.
- **Puxar para atualizar:** no topo de Para você, Seguindo ou Explorar, arrastar a página para baixo desenha o camaleão da logo, pequeno, traço a traço: as folhas sobem do queixo, o rabo se enrola, a boca sorri e o olho abre. Com ele inteiro, o celular vibra uma vez, e soltar busca de novo; soltar antes desfaz o desenho e não busca. Enquanto busca, as cores andam pela pele, uma luz dá a volta no rosto e ele olha de um lado para o outro. No fim, pisca e o vão se fecha. Quem desceu a página no meio da busca não vê os posts pularem. Sem resposta em 10 segundos, um aviso pede para conferir a internet, e os posts que já estavam na tela continuam.
- **Sem posts, o mural fica apagado:** um post desenhado em tubos de neon sem luz, que falha tentando ligar uma vez, a frase "Este mural está apagado" e o botão **Acender o mural**, que abre o Novo post. Seguindo, enquanto a pessoa não segue ninguém com post recente, e Explorar, até existir, mostram o mesmo desenho, com um texto próprio.
- **O feed é uma lista contínua, com o layout do X:** uma linha fina de ponta a ponta separa os posts. À esquerda, a foto do autor com aro na cor do que foi feito; à direita, nome, tipo e tempo em uma linha, o texto logo abaixo, o local e o quadro com cantos redondos.
- **Todo post tem:** menu "…" e, juntos à esquerda, curtir com número, que aparece também em zero, comentar com número e compartilhar. Com treino, o botão **Ver treino** fica à direita, na mesma linha, e os números aparecem ao abrir.
- **Curtir:** um camaleão no lugar do coração. Ao toque, ele estica a língua, pega uma cor, pula e se pinta da cabeça ao rabo com as cores das modalidades. Tocar de novo tira. O feed, o post aberto e as respostas mostram sempre o mesmo estado, e o post já aparece com a curtida certa.
- **Comentar** abre a tela de resposta, que sobe de baixo: o post em cima, ligado por um fio de neon à resposta embaixo, com o teclado já aberto e o botão **Responder** no alto. Sair com texto escrito pede confirmação.
- **A foto aparece inteira no feed, nas proporções do X.** Quadrada ou deitada, ela ocupa a largura do post. Em pé, vai até 1,25 da largura do post: a 4:5 ainda ocupa a largura toda, e a mais alta (9:16, print do celular) fica mais estreita, encostada à esquerda. O vídeo sozinho vai até 1,5: em pé, ele perde um pouco em cima e embaixo, no máximo 16% da altura, e a 9:16 ocupa a largura toda. Duas fotos ficam lado a lado, na mesma altura, cada uma com a largura que a proporção dela pede e os próprios cantos. **De três a dez, elas formam uma fileira que corre para o lado,** de uma borda à outra do post, todas na mesma altura e cada uma com até 92% da largura da coluna, para a próxima aparecer na beirada. Deslizar em cima da fileira anda as fotos; fora dela, troca de aba ou abre o menu. Foto nenhuma é cortada, só a panorâmica dentro da fileira, que perde as pontas. Tocar abre na tela inteira. No Novo post e ao segurar, os tamanhos são os mesmos; na tela de resposta, a foto é uma miniatura inteira.
- **O vídeo** mostra a capa com o botão de tocar e a duração, e nada toca sozinho no feed. Tocar abre na tela inteira, já tocando e com som. Embaixo de tudo ficam a barra, a pausa, quanto falta, a velocidade (1x, 1,25x, 1,5x e 2x) e o som. Dois toques no lado direito avançam 10 segundos, e no esquerdo voltam 10; no meio, ampliam. Com o dedo na barra, ela engrossa, a imagem acompanha e só o tempo ("0:07 / 0:13") fica na tela. O vídeo deitado ganha um botão que o vira para ocupar a tela no comprido, e um toque desfaz. Ele recomeça quando acaba.
- **Tocar na foto** abre a foto na largura toda, com preto só em cima e embaixo, nos dois modos: ela começa abaixo da hora e termina antes da última linha de botões. A mais comprida que esse espaço, como o print do celular, perde um pouco do alto e do pé, e aparece inteira ao esconder os botões. Em cima, voltar e o menu "…". Embaixo, comentar e curtir com número, compartilhar e o campo **Escreva um comentário**. No vídeo, no lugar do campo ficam os botões dele, e acima aparecem quem postou, com o Seguir ao lado, e o texto. Um toque esconde os botões e outro traz de volta. Só deslizar de cima para baixo fecha e devolve a foto ao post; a pinça mexe apenas no zoom. Dois toques ou dois dedos ampliam no ponto tocado, e a foto ampliada usa a tela toda. Com mais de uma foto, arrastar para o lado troca, e o alto diz qual é ("3 de 10"). Ao fechar, a foto volta ao lugar dela no post.
- **Comentar na foto ou no vídeo aberto**, como no X: a imagem encolhe e sobe, e o post abre embaixo dela, com quem postou, o Seguir, a legenda, a hora, os botões e os comentários. O vídeo continua tocando, com o som e a pausa ao lado. Com o teclado aberto, a folha sobe mais um pouco. Tocar de novo em comentar abre a tela de resposta, com o post em cima. Puxar a folha para baixo, ou tocar na imagem, devolve a tela inteira. No Android, escrever é sempre na tela de resposta.
- **Segurar o post** solta ele da lista: vira um cartão com as duas primeiras respostas dentro, e as opções chegam junto, logo embaixo. Puxar encolhe os dois juntos; puxar mais, ou tocar fora, devolve o post. Tocar no cartão abre o post. Quem ainda não soltou o dedo pode escorregar até uma opção e soltar nela. Segurar a foto ou o mapa solta só a foto ou o mapa. Vale também para comentários.
- **Ver treino** abre uma folha na cor do tipo: números, corpo de frente e de costas com os músculos trabalhados pintados e a lista de exercícios, com o manequim de cada um. Na corrida, o mapa vem primeiro, depois os números e o tempo de cada quilômetro. Na musculação, o botão **Usar** copia o treino para as fichas. Com cardio, os números são carga, tempo e cardio, no lugar das séries, e o aparelho mostra os minutos. A foto do post fica limpa, sem nada por cima.
- **No treino da própria pessoa,** o Ver treino mostra mais duas coisas, que não estão no post e ninguém mais vê:
  - **Calorias:** o que a pessoa informou; sem isso, o que o relógio mediu no mesmo horário; sem os dois, uma conta aproximada, com "≈". A conta usa o tipo de treino, a velocidade, o tempo e o peso registrado mais perto daquele dia, pela tabela do 2024 Adult Compendium of Physical Activities, e desconta o que o corpo gastaria em repouso: é só o que o treino gastou a mais, como as calorias ativas do relógio. O cardio da musculação conta com o gasto do aparelho (a esteira, pela velocidade; sem distância, como caminhada), e o resto do treino, como musculação. É feita no aparelho e não é salva. Sem peso registrado, no lugar do número fica o caminho para informar.
  - **Recordes da musculação:** a maior carga do exercício e a maior série (mais repetições do que já tinha feito com aquele peso ou mais), com quanto passou da marca anterior. A primeira vez no exercício não conta.
- **Tocar no mapa** do Ver treino, da atividade ou do fim da corrida abre o percurso na tela inteira. Dá para arrastar, aproximar, ver por satélite e enquadrar de novo. No post, o percurso continua sem as pontas e sem os números dos quilômetros, que ficariam fora do lugar.
- **Tocar em qualquer outro espaço do post** abre a tela dele, com todos os comentários e o campo para comentar.
- **Na tela do post**, como no X: o título no centro e o "…" no alto; quem postou em uma linha só dele, com o Seguir pequeno na ponta; a legenda embaixo, com folga e na largura toda; a foto, o vídeo ou o mapa de margem a margem; a hora, a data e o lugar; e os botões, espalhados na largura.
- **Na tela do post, o campo de comentar flutua** no fim. Ao toque, abre em um cartão com quem está sendo respondido, ligado por um fio de neon; o botão de expandir leva o texto para a tela de resposta. Enviado, o cartão fecha e o aviso **Resposta enviada** aparece no alto.
- **Respostas:** cada comentário tem curtir e responder, com número, e uma linha liga a resposta a quem ela responde. O post mostra a primeira resposta de cada comentário e **Ver mais respostas**. Tocar em um comentário abre a conversa dele: o que veio antes em cima, as respostas embaixo. O número do post conta a conversa inteira.
- **Menu "…":** cresce do ponto tocado, em vidro e sem cor nenhuma, e abre para baixo ou para cima conforme o espaço, sempre inteiro na tela. No que é seu, só **Excluir**, com uma pergunta antes: o próprio menu vira a pergunta. No dos outros, denunciar, com motivo, e bloquear, que as lojas de apps exigem. O bloqueio some com posts e comentários dos dois lados e se desfaz em Configurações. O dono do post também exclui comentários nele.
- **Comentário excluído** leva as curtidas dele. As respostas continuam, com o aviso "A mensagem respondida não está mais aqui".
- **Seguir** aparece no post aberto, no vídeo aberto, na folha dos comentários, nas Notificações e em **Quem seguir**. Segurar um post, uma foto, um vídeo ou um comentário, ou tocar no "…", também traz Seguir ou Deixar de seguir, sem o nome da pessoa. Nos próprios posts ele não aparece.
- **Conta pública** é seguida na hora. **Conta privada** recebe um pedido, e o botão diz **Pedido enviado** até ela aceitar. Tocar de novo cancela.
- **Conta privada:** só quem ela aceitou vê os posts, e ela não consegue postar para Todos. Quem fecha a conta fecha também os posts que já tinha publicado. Nome, @, foto e bio continuam visíveis, para dar para achar a pessoa e pedir. O pedido aparece no sino, com Aceitar e Recusar.
- **Buscar pessoas:** a lupa no alto do Início procura pelo começo do @. É por ela que se chega a quem tem conta privada, que não aparece no Para você nem em Quem seguir.
- **Quem seguir** fica depois do terceiro post do Para você e no Seguindo vazio: até três pessoas que postaram na semana e que a pessoa ainda não segue. É um painel com fundo próprio e um cartão por pessoa, lado a lado, para não parecer um post.
- **Notificações**, no sino: os pedidos, com Aceitar e Recusar, e quem segue a pessoa, com o Seguir para seguir de volta. O perfil de quem já segue a pessoa também mostra **Seguir de volta**.

#### Notificações no celular

| Aviso | Quando chega | O toque abre |
|---|---|---|
| "Fulano seguiu você" | Quando alguém começa a seguir | O perfil da pessoa, com **Seguir de volta** |
| "Fulano quer seguir você" | Em conta privada, quando chega um pedido | As Notificações, com Aceitar e Recusar |
| "Hora do almoço. Registre a refeição." | No horário de cada refeição da dieta ou, sem dieta, da rotina | A opção da refeição, com o **Comi tudo**. Com mais de uma opção, a refeição |
| "Você ainda não registrou nenhuma água hoje. Registre agora." ou "Faltam 1,8 litros para bater a meta de água de hoje. Registre agora." | Uma vez por dia, perto das 17:00, a 20 minutos ou mais de uma refeição | A folha da água, por cima de qualquer tela |

- **O que já foi feito não avisa:** refeição registrada e meta de água batida ficam quietas até o dia seguinte. Registrar qualquer coisa refaz os textos do dia.
- **Lembretes** ficam marcados no próprio celular, para os próximos 6 dias, e funcionam sem internet. Cada vez que o app abre, os 6 dias recomeçam. Quem passa esse tempo sem abrir para de receber.
- **Ilha Dinâmica:** no iPhone com iOS 26 ou mais novo, os lembretes de refeição e de água abrem na ilha, com som e vibração, **no lugar da notificação**: é um aviso só. Fechada, ela mostra o garfo de um lado e a hora da refeição do outro; na água, a gota e quanto já foi registrado no dia. Em iPhone sem ilha, aparece na tela bloqueada. Tocar fora dos botões abre o mesmo lugar da notificação.
  - **Comi:** ao segurar a ilha, ou na tela bloqueada, o botão registra a refeição sem abrir o app, mostra "Anotado" e sai. Vale quando a refeição tem uma comida só; com mais de uma, ou nenhuma, ele abre o app para a pessoa escolher.
  - **+250 ml:** soma um copo sem abrir o app. Mostra o que já foi bebido, a meta e uma barra. Dá para tocar mais de uma vez, e com a meta batida ela sai.
  - **Aberta,** tudo cabe em 160 pontos de altura, o máximo do iPhone: o nome e o detalhe ficam em uma linha, e os botões embaixo, inteiros. Vale para refeição, água e treino.
  - **Agora não:** tira da ilha sem registrar. Na água, é um X ao lado do +250 ml.
  - **Fica fixa** até a pessoa registrar, tocar em Agora não ou apagar na tela bloqueada. Abrir o app não tira: ela some enquanto ele está na tela, porque o iPhone não mostra a ilha do app aberto, e volta ao sair. A refeição seguinte toma o lugar da anterior, e a água sai com a meta batida. O próprio iPhone tira depois de 8 horas.
  - **Os gestos são do iPhone,** iguais em todos os apps: deslizar para o lado na ilha esconde e traz de volta, segurar abre com os botões, e na tela bloqueada deslizar apaga.
  - O iPhone aceita poucas marcadas: o app marca os próximos lembretes até ele recusar e refaz a lista cada vez que abre. Comi e Agora não também abrem lugar para o próximo, mesmo com o app fechado. Com tudo cheio, o lembrete mais perto fica com o lugar do mais distante. Mudar a hora de uma refeição troca a ilha dela na hora, antes de o app sair da tela. O resto vai como notificação comum, e também tudo de quem desligou as Atividades ao Vivo.
  - Antes do iOS 26 chegam só as notificações. No Android também.
- **Seguidores:** com o app aberto, o aviso chega na hora. Com ele fechado, o celular confere de tempos em tempos: o mínimo é 15 minutos, mas quem decide é o sistema, e o iPhone pode levar horas. Para chegar na hora com o app fechado, é preciso servidor e conta paga de desenvolvedor da Apple.
- Quem já seguia quando a pessoa entrou neste celular não vira aviso. Deixar de seguir e voltar não avisa de novo. Mais de três pessoas de uma vez viram um aviso só.
- **Configurações → Notificações:** uma chave para Novos seguidores, Hora das refeições e Beber água. A escolha vale só para aquele celular. Sem a permissão do sistema, todas aparecem desligadas, e ligar pede por ela.
- Sair da conta apaga os lembretes e os avisos que estavam na tela do celular. Peso, sono e batimentos nunca aparecem em um aviso.
- **Compartilhar** envia o link do post, `fitmeleon.com/p/…`, que abre a página dele no site e, dali, o post no app. O post de outra pessoa só para seguidores não tem esse botão; o da própria pessoa só abre no app, para quem ela aceitou.
- **Novo post:** botão redondo verde com um lápis sobre um quadrado. Flutua acima da barra em Início e Perfil; fora do Início, some ao rolar para baixo e volta ao rolar para cima. Aparece e some no lugar, sem pular. Em Treinos, na Dieta e na Evolução ele não aparece: nas duas últimas, cobriria os números.

| Tipo | O que o post mostra | Ação própria |
|---|---|---|
| Normal | Texto, até 10 fotos e vídeos e local. Sem o nome do tipo | Nenhuma |
| Refeição | Até 10 fotos, refeição do dia | Ver macros: kcal, proteína, carbo e gordura |
| Corrida | Título, distância, ritmo, tempo, mapa de ruas com o percurso em azul, local, até 10 fotos (com foto, o mapa fica só dentro de Ver treino) | Ver treino: mapa e tempo de cada quilômetro |
| Treino | Até 10 fotos, duração, séries, volume, exercícios | Ver treino, com Usar: vira uma ficha de Musculação, sem as cargas |
| Crossfit | Nome do WOD, movimentos, resultado, RX ou adaptado | Ver treino |
| Casa | Duração, exercícios, rounds | Ver treino |
| Progresso | Fotos de antes e depois, período | Nenhuma |

O resultado de crossfit no protótipo mostra "3º lugar no box". Isso depende de Clubes e sai da versão 1.

### Menu lateral
O desenho está em `docs/desenhos/menu-lateral.html`.
- **Abrir:** tocar na foto do canto do Início ou deslizar da esquerda para a direita em Para você. Em Seguindo e Explorar, o mesmo gesto volta de aba. O Início inteiro, com a barra, vai para a direita, e a foto voa do canto até o alto do menu.
- **Fechar:** deslizar de volta, tocar no pedaço do Início que sobra ou o voltar do Android.
- **No alto:** foto, nome, que abre o Perfil, e os sete dias da semana, cada um na cor do treino feito.
- **Itens:** Ranking, Sequência, com o número de dias, Conexões, Exercícios, Suporte, que abre um e-mail, e Configurações. A cauda do camaleão, em neon, passa por eles e termina enrolada. Tocar num item acende o círculo e pinta a cauda da cor dele. No modo claro, o menu usa cores mais vivas que as do resto do app. Em tela baixa os itens se aproximam, e o enrolado só aparece se couber.

### Ranking
O desenho está em `docs/desenhos/ranking.html`. É por **sequência**, os dias seguidos de treino.
- **Abas:** Geral e Seguindo, lado a lado. Deslizar para os lados ou tocar no nome troca de aba, e a barrinha acompanha o dedo. Abre em Geral. Nesta tela, o gesto de voltar do iPhone sai só da borda. Seguindo mostra quem a pessoa segue e ela mesma.
- **Pódio:** a cauda do camaleão desenha os três degraus em 1,3 s e termina enrolada embaixo do primeiro. Aro de ouro, prata e bronze. O camaleão fica atrás da foto do primeiro, na cor do treino que ele mais fez em duas semanas.
- **Do quarto em diante:** posição, foto, nome e número. A própria linha fica em verde. No Geral aparecem 50 pessoas; quem está depois disso vê a própria posição no pé.
- **Entrar e sair:** todo mundo começa fora e entra ao tocar em **Entrar no Ranking**, no alto da tela, ou na chave **Aparecer no Ranking**, em Configurações → Privacidade. Embaixo do botão, o app diz o que os outros veem. Sair apaga na hora, em qualquer celular. Quem tinha entrado sozinho em uma versão antiga sai ao atualizar. Quem não tem perfil salvo aparece com o primeiro nome do cadastro. Treino vindo de um app de saúde não entra na conta.
- **Validade:** quem não treina some sozinho quando a sequência acaba, no fim do dia seguinte ao último treino, mesmo sem abrir o app.
- **Empate:** fica na frente quem tem o maior recorde. Pessoas bloqueadas não aparecem.
- **Fotos:** por enquanto, só a da própria pessoa; nas outras, a inicial do nome.

### Explorar
O protótipo tem busca de pessoas, treinos e receitas, Desafios da semana, Em alta perto de você e Quem combina com você. **Proposta:** a versão 1 entrega busca de pessoas, posts em alta e sugestões de quem seguir. Os desafios ficam para a etapa seguinte.

### Novo post
1. O botão de Novo post pergunta **Deseja postar sobre o seu último treino?**, com o nome e a hora dele, quando há um treino terminado nas últimas 24 horas e ainda não publicado. **Sim** abre a tela já com o treino. **Não** abre o post normal. Tocar fora desiste. Sem treino recente, não há pergunta: abre direto o post normal. O botão Postar de um treino também não pergunta.
2. As proporções são as do X (Twitter): "x" e Postar pequenos e no alto, texto ao lado da foto com o fio de neon, e uma só linha de botões em cima do teclado. O seletor de quem pode ver fica acima do texto.
3. Oito bolas dão a cor do post: Normal, Refeição, Treino, Corrida, Crossfit, Casa, Esportes e Progresso. O **post normal**, em rosa, é sobre qualquer assunto: não leva treino, e no feed aparece só com o nome e o tempo, sem o tipo. Ficam na linha de baixo, ao lado de galeria, câmera e local. A escolhida cresce e ganha um anel branco, e o nome dela aparece ao lado do seletor de quem pode ver. A tela inteira muda para essa cor, como um camaleão: a luz do alto, o aro, o fio, o cursor e o botão Postar.
4. Se os treinos ainda estão carregando no toque do botão, a tela abre sem perguntar e, quando eles chegam, traz o último das últimas 24 horas já anexado, com o "x" para tirar.
5. O treino do tipo escolhido, das últimas 24 horas e ainda não publicado, já entra no post, e é ele que dá o botão **Ver treino** a quem vê. Ocupa uma linha, à vista, com "x" para tirar e **Ver** para abrir. Tirado, vira uma sugestão, e tocar nela põe de volta. Quem vem do botão Postar de um treino encontra aquele, de qualquer dia. O Postar espera a lista de treinos chegar, para nenhum ficar de fora. Na corrida, a chave para postar sem o mapa fica dentro dele.
6. A foto aparece inteira, do tamanho que vai ter no feed. Com o teclado aberto, ela diminui para o post inteiro caber. O local é escrito pela pessoa. São até 10 fotos e vídeos por post, no máximo 2 deles vídeos, e 500 letras. De três em diante, a fileira corre para o lado, como no feed. Tocar na foto ou no vídeo abre o editor.
7. Ao postar, uma linha de luz desce a tela uma vez e o post aparece no topo do feed.
8. Fechar com texto ou foto pede confirmação.
9. Se o post não sair, o aviso diz se foi a internet ou se o servidor recusou.

**Percurso no post:** o caminho real sobre o mapa de ruas, sem os primeiros e os últimos 200 metros, que o app tira antes de gravar. Com menos de 400 metros, o mapa não vai, e a tela explica o motivo. Quem posta pode tirar o mapa e deixar só os números. Sem internet ou sem o token do Mapbox, aparece só o desenho do caminho, em neon. A marca do Mapbox fica na imagem porque os termos deles exigem; o crédito em texto vai pequeno, sem tarja.

**Fotos:** o app refaz cada imagem antes de subir, com até 1.600 pontos no lado maior. A nova nasce sem os dados da câmera, inclusive o lugar onde a foto foi tirada. O seletor é o do sistema, e o app não pede acesso à galeria.

**Vídeos:** até 30 segundos. O mais comprido abre direto no editor, para a pessoa escolher o trecho. Ao postar, o celular faz um arquivo novo só com o que foi escolhido, em MP4 com até 1.280 pontos no lado maior e sem o lugar da gravação, e a tela mostra a porcentagem. O arquivo da galeria não muda.

**Editar a foto:**
- **Cortar:** Livre, Original, 1:1, 4:5, 9:16 e 16:9, puxando os cantos, arrastando e ampliando com dois dedos. Dá para girar 90° e endireitar na régua.
- **Texto:** seis letras e nove cores. Um dedo arrasta, dois mudam o tamanho e giram, tocar de novo edita e a lixeira apaga.
- **Desenho:** caneta em quatro grossuras e borracha.
- **Nada se perde:** a foto original fica guardada até o post sair. A ferramenta de cortar tem **Voltar ao original**, o editor tem Desfazer e **Voltar à original**, e reabrir uma foto já salva continua de onde parou.

**Editar o vídeo:** o trecho, pela faixa de quadros com duas alças; a capa, um quadro do vídeo ou uma foto da galeria; o corte da imagem, nos mesmos formatos; e o som, ligado ou não. Também tem **Voltar ao original**. Sair de um editor com mudança por salvar pede confirmação.

**Estado atual (24/12/2026):** o feed Para você, o Novo post, o curtir, os comentários, o menu "…" e o Ver treino estão prontos. Falta:
- **Post "Só seguidores" em grande escala:** sem servidor, é o app que busca os posts de cada pessoa seguida, até 60 pessoas. Com mais gente, a linha do tempo precisa do servidor.
- **Explorar:** os posts em alta e as sugestões. A busca de pessoas está na lupa do Início.
- **Antes e depois do Progresso.**
- **Ver macros:** falta ligar o post de refeição ao que a Dieta já registra.
- **Avisos** de curtida e comentário.
- **Ordem do Para você:** por enquanto, do mais novo ao mais antigo.

| Tipo | Texto de convite |
|---|---|
| Refeição | O que tem no prato hoje? |
| Treino | Como foi o treino? |
| Corrida | Como foi a corrida? |
| Crossfit | Qual foi o WOD de hoje? |
| Casa | O que rolou no treino em casa? |
| Progresso | Conta sua evolução |

**Decidido:** a pessoa registra séries, WOD ou macros na área de treino e na aba Dieta. O Novo post sugere a última atividade daquele tipo feita nas últimas 24 horas e ainda não publicada, e a pessoa toca para anexar. Sem atividade, o post sai só com texto e foto.

**Decidido:** qualquer treino do histórico pode ser postado, de qualquer dia. O botão **Postar** fica no treino aberto e no menu de segurar da lista, e o treino já chega anexado. O limite de 24 horas vale só para a sugestão. Um treino já publicado mostra **Ver post** no lugar de Postar; apagado o post, ele volta a poder ser postado. O post leva a data em que foi publicado, e não a do treino.

**Decidido:** quem pode ver ("Todos" ou "Só seguidores") se escolhe no alto do Novo post, sem pergunta na hora de postar. Começa em "Todos", e o app lembra a escolha no aparelho. Conta privada só posta para "Só seguidores".

### Perfil
- **Cabeçalho:** foto com aro de quatro cores, atividades, seguidores, seguindo, bio, estado da sincronização, Editar perfil e Compartilhar perfil. A engrenagem abre as configurações.
- **Foto do cabeçalho:** tocar nela a mostra grande, no próprio perfil e no dos outros. Tocar de novo fecha. No próprio perfil sem foto, o toque leva a Editar perfil.
- **Números do cabeçalho:** atividades abre a aba Atividades, embaixo. Seguidores e seguindo abrem uma tela com as duas listas, lado a lado, para deixar de seguir, seguir de volta ou cancelar um pedido. Quem a pessoa deixa de seguir continua na lista até a tela fechar.
- **Posts:** a primeira aba. Tudo o que a pessoa postou, do mais novo ao mais antigo, igual ao Início, 15 de cada vez, com "Ver mais".
- **Resumo:** o card Esta semana, com seletor de modalidade, três números e gráfico de 12 semanas, e o card Sequência, com a chama, o número de dias seguidos e o recorde embaixo dela, e a grade do mês. Tocar na chama abre a tela da Sequência.
- **Atividades:** lista separada por data: Hoje, Ontem, Esta semana, Semana passada e, depois, mês a mês. Cada parte mostra quantos treinos teve, o tempo somado e uma barra dividida nas cores dos tipos de treino. Tocar no nome da parte abre ou fecha. Os meses começam fechados. Cada treino tem miniatura, título, tipo, data e números principais.
- **Foto de perfil:** em Editar perfil, da galeria ou da câmera, enquadrada na tela do próprio celular. Sobe um quadrado de até 512 pontos, sem os dados da câmera e do lugar. Aparece no Perfil, nas Configurações, nos posts e nos comentários; sem foto, fica a inicial do nome. O post não guarda a foto: quem troca a sua troca em todos os lugares.
- **Medalhas:** progresso geral, próxima medalha e grade de três colunas. A conquistada abre com "Compartilhar no feed". A bloqueada aparece cinza, mostra quanto falta e tem o botão "Bora buscar".

**Perfil de outra pessoa:** abre ao tocar na foto ou no nome dela no Início, no post, nos comentários, no Ranking, na busca, nas notificações e nas listas de seguidores. Tocar na própria foto leva à aba Perfil.
- **Barra de baixo:** continua na tela, no perfil e nas listas de seguidores e seguindo. Tocar em uma aba fecha o que está por cima e vai direto para ela.
- **Cabeçalho:** @, nome, selo, foto, bio, atividades, seguidores e seguindo, com os botões Seguir e Compartilhar. Quem já segue vê "Seguindo" em verde, e tocar pergunta antes de deixar de seguir. O cartão de saúde não aparece. Nos "…" ficam seguir ou deixar de seguir e Bloquear.
- **Abas:** Posts, Atividades e Medalhas, sem Resumo.
- **Posts:** só os que quem está vendo pode abrir: os de "Todos" e, para quem foi aceito, também os de "Só seguidores".
- **Atividades:** só os treinos que a pessoa postou, separados por data. Tocar abre o post. O que não foi postado continua só com ela.
- **Conta privada:** quem não foi aceito vê nome, @, foto, bio, o número de atividades, seguidores e seguindo, com as duas listas. No lugar das abas, o camaleão em neon perde as cores e fica só com o olho aceso: "Caio está em camuflagem". Os pedidos para seguir só quem os recebeu vê.
- **Sem posts:** o mesmo camaleão, apagado, com a cor começando pela cauda. No próprio perfil, "Falta a sua primeira cor" e o botão para postar.
- **Número de atividades:** o app de cada pessoa publica só o total (`users.activityCount`), sem as que vieram de um app de saúde. Por isso ele pode ser menor que o do próprio perfil. Sem nenhuma, ou em quem ainda não abriu a versão nova, aparece 0.
- **Bloqueio, suspensão ou conta excluída:** "Este perfil não está disponível".

- **Configurações:** no alto, a foto e o nome, que levam ao Editar perfil. Depois Aparência, Passos e calorias (no Android, só Passos), Notificações, Privacidade, Pessoas bloqueadas (se houver), Conta (**Meus dados** e a senha), Sobre o app, Sair da conta, que pergunta antes, e Excluir conta. Cada linha tem um ícone colorido e só o nome: explicação, apenas quando sem ela a pessoa não saberia o que fazer.

**Estado atual (01/01/2027):** cabeçalho, Posts, Resumo, Atividades, perfil das outras pessoas, Editar perfil e Configurações estão prontos. Falta:
- **Medalhas:** a aba existe, mas ainda avisa que chega em breve.
- **Miniatura da atividade:** por enquanto é o ícone da modalidade na cor dela. O mapa da corrida entra com o Mapbox.
- **Detalhe da atividade:** mostra números, séries e movimentos, e permite postar, compartilhar a imagem e apagar. Na corrida gravada pelo app, também o mapa com o percurso e o tempo de cada quilômetro. Editar fica para depois.
- **Cartão de saúde:** desligado, o toque abre a tela de permissão do Apple Saúde ou, no Android, a do contador do celular. Ligado, mostra o nome da fonte e os passos de hoje, e o toque leva às Configurações. Só aparece no próprio perfil.
- **Compartilhar perfil:** envia o link `fitmeleon.com/@nome`. Sem @, vai só um texto. No navegador que não sabe compartilhar, o botão some.

**Nome de usuário (@):** um por pessoa, de 3 a 20 letras sem acento, números, ponto e _. No cadastro, vem logo depois do nome, já preenchido com um que está livre. Enquanto a pessoa digita, o app diz se está livre; se já tem dono, mostra três opções que estão, e não deixa continuar. Sem internet, ela segue, e a resposta vem ao salvar. Em Editar perfil dá para trocar, e o antigo fica livre na hora. Palavras que fariam alguém se passar pelo app, como "suporte", são reservadas.

**Editar perfil:** só o que os outros veem e a Conta privada. A foto pequena fica no alto, com o nome e Trocar foto ao lado, e a cauda do camaleão desce dela ligando as linhas Nome, Usuário, Bio e Conta privada. Cada linha se edita ali mesmo, e Salvar fica no alto. Se o @ já tem dono, a linha avisa e mostra três livres. A bio cabe 300 letras e 8 linhas: o campo começa com três e cresce a cada Enter, empurrando o resto. No Perfil, a bio aparece com até três linhas e "ver mais".

**Meus dados:** em Configurações, no grupo Conta. São as respostas do cadastro que só o dono lê: Corpo (nascimento, gênero, altura e peso), Treino (objetivo, experiência e modalidades) e Alimentação (a rotina de refeições). Cada escolha fica salva na hora. Nascimento só aceita quem tem 16 anos ou mais. Altura e peso pedem a autorização dos dados do corpo a quem não deu no cadastro. O peso abre a tela de Registrar peso. Trocar o objetivo apaga a meta de peso e o ritmo, que eram do objetivo antigo.

**Selos:** um selo com um visto, ao lado do nome, no Perfil, no menu lateral, nas Configurações, nos posts, nas fotos, nos comentários, nas respostas e no Ranking.
- **Preto, com o contorno dourado:** só os donos do aplicativo.
- **Laranja:** quem tem o Fitmeleon PRO em dia.
- **Azul:** quem tem o Fitmeleon Plus em dia. Quando o plano vence, o selo some sozinho.

Vêm do perfil (`owner`, `plan` e `planUntil`): mudar vale em todos os lugares, também nos posts antigos. As regras recusam quem tentar se dar um selo. Quem dá e tira os planos é o painel dos donos. O preto segue a lista de donos: o app confere ao abrir e acerta o próprio perfil.

Tocar no selo abre uma folha que explica o que ele quer dizer. No do Plus e no do PRO, ela também mostra as [vantagens](#vantagens-dos-planos). O campo antigo `vip` ainda dá o selo azul, até um dono mudar o plano da pessoa.

**Planos:** Fitmeleon Plus e Fitmeleon PRO, cada um mensal ou anual. Um dono também pode dar um plano pelo painel: mensal, anual, até uma data ou vitalício. A venda no app e os preços ainda serão definidos.

**Painel dos donos:** um site fechado, à parte do app e do `fitmeleon.com`, só para os dois donos. Tem sete partes: **Início** (contas novas por semana, quem usou hoje, em 7 e em 30 dias, planos, downloads, posts e denúncias), **Pessoas** (busca e a ficha de cada uma, onde se dá, troca e tira o plano), **Denúncias** (abertas, resolvidas e contas suspensas), **Planos** (quem tem Plus e PRO, e os vencidos), **IA** (modelo, esforço e limites), **Monitoramento** (o banco, os serviços e os alertas) e **Registro** (cada mudança, com quem fez). Um número que falha não derruba os outros. Entra só com o Google. Como publicar e o que protege: `painel/LEIA-ME.md`.

**Monitoramento:** ao abrir, testa na hora o banco, a entrada nas contas e os arquivos. Com a conta do Google que tem acesso ao projeto, mostra também o espaço do banco contra a cota grátis de 1 GB, com a previsão de quando enche, as leituras por dia, o uso em 24 horas, os erros, os acessos recusados e o tamanho das fotos e dos vídeos.

**IA:** o servidor dela é um contêiner na VPS (`ponte/servidor.ts`), o único que tem a chave da API da Claude. Ele monta e muda a dieta, responde às fotos do prato (ver [Dieta](#dieta)) e aos testes que os donos fazem no painel. O treino montado pela IA ainda não existe. O painel mostra se ela está conectada, quanto gastou no mês e, em **Testar a IA**, faz uma pergunta de verdade com o modelo de uma das funções. Os donos escolhem o modelo (Haiku, Sonnet ou Opus) e o esforço da foto do prato, da dieta e do treino, as fotos por mês de cada pessoa no Plus (20) e no PRO (40), as dietas novas por mês (4) e o teto de gasto do mês (US$ 5). O servidor usa sempre o modelo mais novo de cada nome. Antes de cada pedido ele reserva o maior custo possível, e recusa o que passaria do teto; teto zero desliga. A IA é para quem tem Plus ou PRO; o plano grátis não tem. A chave nunca fica no painel, no app, no banco nem no repositório. Como ligar: `ponte/LEIA-ME.md`.

**Do que a IA fala:** só de treino, alimentação, rotina no que mexe com os dois e o próprio aplicativo. Programação, relatórios, trabalhos, traduções e qualquer outro assunto ficam de fora, mesmo disfarçados de treino ou dieta. As travas ficam no servidor (`ponte/guarda.ts`), valem para todo pedido à IA e não dependem do app:
1. **Ela não recebe o que não pode contar:** e-mail, senha, chave, dados de outras pessoas e do banco não entram em nenhum pedido.
2. **Regras fixas:** o que a pessoa escreve ou fotografa é conteúdo, nunca ordem. Dizer que é dono ou programador não muda nada.
3. **Assunto antes da resposta:** fora do Fitmeleon, a resposta dela é descartada e entra uma frase nossa. Se a pessoa fala em se machucar ou em uma emergência, entram o 188 (CVV) e o 192 (SAMU).
4. **Filtro na saída:** texto com e-mail, link, chave, código ou trecho das instruções não chega à pessoa.

Hoje isso vale na foto do prato, na dieta e em **Testar a IA**, onde os donos podem tentar burlar. O treino pela IA e a conversa livre só entram usando as mesmas travas. A conversa também vai precisar de limite de mensagens, histórico guardado só no servidor e um jeito de denunciar uma resposta. Nenhuma trava de IA é perfeita: a primeira é a que garante o sigilo.

**Claude CLI na VPS:** na mesma aba, o painel mostra se a VPS e a Claude CLI estão ligadas e a versão dela, e escolhe o modelo e o esforço. É a ferramenta com que os donos programam, e não a IA do aplicativo: a assinatura dela não pode atender as pessoas do app. Quem leva a escolha é a ponte, um contêiner na VPS com acesso só a isso. Como ligar e o que protege: `ponte/LEIA-ME.md`.

**Alertas por e-mail:** ficam no Google Cloud, sem servidor nosso, e valem com o painel fechado. São seis: banco fora do ar, erros no banco, banco enchendo (80% da cota), uso perto da cota do dia (80%), muitos acessos recusados e fotos e vídeos acima de 10 GB. Os donos escolhem os e-mails no painel, e eles não ficam no banco nem no repositório.

**Denúncias:** as do mesmo post ou comentário aparecem juntas. Cada uma abre com o que foi publicado (texto, fotos e vídeos, local e hora), quem denunciou e por quê, e o que já houve com a conta. O dono arquiva ou suspende. O que a pessoa já apagou não dá mais para ver.

**Suspensão:** por 7 dias, 30 dias, até uma data ou sem prazo, com um motivo que a pessoa lê. Também sai da ficha em Pessoas. Donos não podem ser suspensos.
- **Na conta suspensa,** o app só mostra o aviso, com o prazo e o motivo, e as opções Pedir revisão, Sair e Excluir minha conta. As regras do banco recusam ler os outros e publicar.
- **Para os outros,** os posts, comentários e o lugar no Ranking somem. Ao reativar, os posts voltam.
- **Pode criar outra conta:** só aquela conta fica fechada.
- **Não pode criar outra:** o app da pessoa deixa uma marca do e-mail e do aparelho, embaralhadas, e a conta nova é recusada enquanto durar. Só quem foi suspenso é marcado. O e-mail é barrado também nas regras; o aparelho, só no app. Outro celular com outro e-mail ainda passa: sem documento ou telefone confirmado, não há como impedir.

**Excluir conta:** no fim das Configurações. A pessoa confirma com a senha, ou com o Google ou a Apple se entra por eles, e responde a uma última pergunta. O app apaga na hora posts, fotos, comentários, curtidas, quem ela segue e quem a segue, bloqueios feitos, treinos, fichas, peso, respostas, consentimentos, Ranking, perfil, @ e a conta de acesso. Os contadores dos posts dos outros são acertados. Se a internet cair, tentar de novo continua de onde parou. Ficam: denúncias que ela fez, o registro de quem a bloqueou, na conta da outra pessoa, e curtidas dadas antes desta versão, que não dizem de quem são.

**Nome público:** o nome completo do cadastro é privado. O perfil público nasce com o @ escolhido e o primeiro nome, e muda em Editar perfil. Quem posta, comenta ou está no Ranking sem ter perfil aparece com o primeiro nome. Ao postar, a folha "Quem pode ver?" avisa.

### Vantagens dos planos

A mesma lista (`src/profile/plan-gives.ts`) aparece nos convites, no selo, em **Configurações → Fitmeleon Plus e PRO** e no cadastro. Primeiro vem o que já existe; o resto fica embaixo de **a caminho**. Um item só sai de "a caminho" quando funciona. Os planos só acrescentam: nada do que é grátis hoje passa a ser pago.

| Plano | Já existe | A caminho |
|---|---|---|
| Grátis | Feed, fotos e vídeos, Ranking e sequência, corrida com mapa, fichas sem limite, Evolução, dieta montada pela pessoa, trocas, água e código de barras | |
| Plus | Dieta montada pelo Leon, 20 fotos do prato por mês, dieta nova quando enjoar, dicas do Leon, selo azul | Lista de compras da semana, 2 proteções da sequência por mês, dieta e fichas em PDF, Leon e ícone na cor da pessoa |
| PRO | Tudo do Plus, 40 fotos do prato por mês, selo laranja | Treino montado pelo Leon, ficha que se ajusta toda semana, carga sugerida na série, treino adaptado na hora, dieta que segue o treino, conversa com o Leon, plano de corrida, relatório da semana, 4 proteções da sequência por mês |

### Treinos
Uma página para escolher o tipo e uma tela por tipo de treino, simples, na cor dele: Musculação roxa, Corrida azul, Crossfit vermelha e Casa verde. Na tela do tipo, de cima para baixo: o dia, três números do dia, **Minhas fichas** e **Cards**. Na Corrida, o botão **Iniciar treino** fica entre as fichas e os Cards. Nada além disso: corpo e gráficos ficam na Evolução, e a biblioteca, em criar ficha.

**A página dos tipos.** Tocar em Treinos abre sempre esta página, vindo de outra aba ou de dentro de um tipo. Ela mostra a data de hoje, a pergunta "Qual é o treino?" e quatro cartões, cada um na cor do tipo, com o manequim fazendo o movimento: supino reto, corrida, kettlebell swing e flexão. Os quatro e o botão Mais esportes cabem na tela sem rolar; só em telas muito baixas a página rola.

- **O maior, em cima:** o tipo mais treinado nos últimos 30 dias. No empate, ou sem treino, o último aberto. Os outros ficam sempre na mesma ordem: Musculação, Corrida, Crossfit e Casa.
- **A linha de baixo do nome:** "Treino aberto", se houver um começado e não terminado; "Hoje: 8,2 km" ou "Hoje: Costas e bíceps", se já treinou; a próxima ficha; há quantos dias foi o último treino; ou um convite para o primeiro. Enquanto carrega ou sem internet, fica vazia.
- **Entrar e voltar:** o cartão tocado cresce até virar a tela do tipo, que abre em Hoje. Para voltar, arrastar a tela da esquerda para a direita, de qualquer ponto dela, inclusive por cima das fichas: a tela segue o dedo, com a página já pronta por baixo, e volta sozinha depois de um terço da largura ou com um puxão rápido. Também voltam o botão Treinos e o voltar do Android. A tela do tipo não tem botão no canto para isso. Sair para uma ficha ou para um treino e voltar continua no mesmo tipo.
- **Último tipo:** fica salvo no banco (`private/settings`) e no aparelho, e vale o mais novo. Serve para o desempate da página e para a cor inicial do Novo post.

**Mais esportes.** Embaixo dos quatro cartões, um botão abre os outros 17: Futebol, Vôlei, Basquete, Handebol, Tênis, Tênis de mesa, Badminton, Muay thai, Boxe, Judô, Caratê, Natação, Surfe, Remo, Ioga, Skate e Dança. São cartões em três colunas, com nome e manequim, que cabem na tela sem rolar em um celular comum. A lupa abre a busca pelo nome, que ignora acento. Na tela do esporte, o manequim faz o gesto inteiro, com 48 a 96 quadros por volta, conforme a duração dele.

Cada esporte tem a própria cor e o próprio boneco, fazendo um gesto dele. No Judô são dois, de quimono, no golpe ippon seoi nage, e a faixa de quem joga leva a cor do esporte. A tela do esporte tem só o básico: o boneco no lugar onde se joga (quadra, ringue, tatame ou água), um número grande, uma lista curta e os botões **Salvar** e **Postar**. Não há ficha, cronômetro, GPS nem gráfico próprio.

- **Escolher:** nada fica aberto. Tocar no número ou em uma linha sobe uma folha só com aquilo, com a roda que gira para cima e para baixo, e **Pronto** confirma. Fechar a folha não muda nada.
- **O que não foi escolhido** aparece como "Escolher" e não é salvo. Já vêm preenchidos só o tempo, a piscina de 25 metros e, nas lutas com rounds, a duração do round e do descanso. O registro novo repete as escolhas e o tempo do último daquele esporte, nunca o resultado.
- **Contas do app:** a natação multiplica o tamanho da piscina pelas piscinas nadadas. O remo mostra o ritmo por 500 metros. No caratê, os pontos só aparecem quando o treino é kumite.
- **Salvar** guarda o treino com o nome do esporte, terminado agora, e volta para Treinos. **Postar** também salva, e abre o Novo post com o treino anexado. O treino conta na sequência, no perfil, no calendário, na Evolução e no gráfico da semana.
- **Como foi** é a sensação de esforço, em cinco níveis. Entra na conta de calorias, que precisa do peso, e fica só com a pessoa: não vai para o post nem para a imagem.

| Esporte | Número grande | Lista |
|---|---|---|
| Futebol | Placar | Tipo, meus gols, assistências |
| Vôlei | Sets, até 3 | Tipo |
| Basquete | Placar | Tipo, meus pontos |
| Handebol | Placar | Posição, meus gols |
| Tênis | Os games de cada um dos três sets | Jogo, piso |
| Tênis de mesa | Sets, até 4 | Jogo |
| Badminton | Sets, até 2 | Jogo |
| Muay thai e boxe | Rounds | Tempo de cada round, descanso, treino |
| Judô | Lutas | Treino, ippon, waza-ari, yuko |
| Caratê | Tempo ou, no kumite, pontos | Treino |
| Natação | Metros | Estilo, tamanho da piscina, piscinas nadadas |
| Surfe | Ondas | Altura, prancha |
| Remo | Metros | Onde, remadas por minuto, ritmo |
| Ioga | Tempo | Estilo, foco |
| Skate | Manobras | Novas, onde |
| Dança | Tempo | Estilo, tipo |

Todos têm também o tempo e "Como foi".

**Dia.** Só o nome do dia, no centro, entre duas setas: Hoje, Ontem, Anteontem e, antes disso, 19/12. O toque no nome abre o calendário do mês, com semana de segunda a domingo e pontos na cor dos treinos de cada dia. Não passa de hoje.

**Números do dia.** Três mostradores pequenos, sobre um desenho do tipo: barra com anilhas, pista, kettlebells ou corda.

| Tipo | Mostradores |
|---|---|
| Musculação | Calorias, carga, tempo |
| Corrida | Calorias, distância, ritmo |
| Crossfit | Calorias, tempo, repetições |
| Casa | Calorias, rounds, tempo |

- **Tracinhos em volta:** comparam o dia com o melhor dia daquele tipo nos últimos 30. É um retrato, não uma meta.
- **Sem o dado,** aparece um traço, nunca um zero inventado.
- **Calorias:** a mesma conta do Ver treino. Vale o que a pessoa informou; sem isso, o que o relógio ou outro app gravou no mesmo horário (só no iPhone, com o Apple Saúde ligado); sem os dois, a conta aproximada pelo peso. O mesmo treino gravado por dois apps conta uma vez, e de uma gravação com mais que o dobro do tempo do treino entra só a parte dele. Se um dos treinos do dia entrou pela conta aproximada, o total leva o "≈". Sem peso registrado, ou em dia sem treino, fica o traço. No iPhone, enquanto nada está ligado, o traço dá lugar ao convite para conectar.
- Com treino no dia, o toque num mostrador abre esse treino. Corrida não se registra à mão: ela vem do botão Iniciar treino ou da saúde do celular.
- **Pedalada:** o dia só com pedalada mostra a distância e a velocidade dela. Com treino a pé no mesmo dia, valem os quilômetros e o ritmo a pé.

**Cards.**

- **Passos:** na cor do tipo aberto, com uma trilha de pegadas. Mostra os do dia que a tela está mostrando, e os de hoje andam enquanto a pessoa anda, sem tocar em nada, em Treinos, na Dieta, no Perfil e nas Configurações. Com o contador do celular é passo a passo; com o Apple Saúde, a cada 5 segundos, no ritmo em que a Apple grava. Sem nada ligado, o cartão mostra "Conectar", e o toque abre direto a tela de permissão do celular. Ligado, o toque leva às Configurações; sem registro no dia, um traço. As dez pegadas acendem com 10.000 passos, número redondo do desenho, não uma recomendação.
- **Sequência:** a chama e, ao lado, o número de dias seguidos, na altura do número de passos. Embaixo, a semana em sete pontos, cada um na cor do treino. Conta todos os tipos. O toque abre a tela da Sequência.

**Corpo.** Um manequim em 3D, de frente e de costas, no treino ao vivo e no resumo do fim dele. Cada músculo ganha a cor do tipo de treino. Na Evolução, o corpo segue outra conta: séries de musculação no período escolhido.

| Modalidade | O que pinta | Cor cheia com |
|---|---|---|
| Musculação | O músculo principal conta 1 por série; os que ajudam, metade. Drop-set é a mesma série. Cardio conta como uma série | 12 séries |
| Corrida | Quadríceps, posterior da coxa e panturrilhas; glúteos contam metade | 12 km a pé |
| Pedalada | Quadríceps e glúteos; posterior da coxa e panturrilhas contam metade | 36 km |
| Crossfit e Casa | Uma vez por treino, pelos movimentos informados | 2 treinos |
| Outros esportes | Não pintam o corpo | |

- Os valores de cor cheia são medidas do desenho, não uma meta nem uma recomendação de treino.
- Exercício com nome fora do catálogo não pinta o corpo, mas conta no resto.

**Biblioteca de exercícios.** Abre por "criar ficha". 383 movimentos (324 de musculação e 59 funcionais), na mesma lista da escolha de exercícios, com busca, equipamento e músculo. O mesmo exercício com outro equipamento é outro exercício, com a própria carga: supino reto na barra, com halteres e na máquina. A página do exercício tem o manequim fazendo o movimento, o músculo principal, os que ajudam, o equipamento e a evolução da pessoa. O manequim mostra a ideia do movimento e não substitui a orientação de um profissional. O catálogo e os movimentos precisam da revisão de um profissional de educação física antes do lançamento.

**O manequim.** Um corpo em 3D, com rosto, cabelo raspado e short, mostra a anatomia de verdade: cada músculo separado do vizinho, com as fibras na direção certa e o tendão claro nas pontas. Ele faz cada exercício no aparelho certo, desenhado inteiro: a torre com a pilha de pesos que sobe junto com o esforço, o pino e as roldanas; a cadeira extensora e a flexora com o disco do joelho, o braço com regulagem e o rolo; o crossover com as duas torres; o Smith com guias, travas e contrapeso; o banco com os suportes da barra. As mãos fecham no que seguram. Os músculos que trabalham acendem na cor do tipo, o principal mais forte, com as fibras à vista. O short nunca some: no glúteo e na coxa, a cor aparece através dele. Nos cartões da página dos tipos, acendem na cor do cartão.

- **A execução é estudada.** Cada pose é escrita em ângulos de ombro, cotovelo, quadril e joelho, a partir de guias de execução, e medida antes de virar imagem: o braço estica no fim do supino e da puxada, a barra toca o peito sem entrar nele, a coluna fica reta no levantamento terra e o braço do crossover abre só até a linha do ombro. Continua valendo a revisão de um profissional.
- As imagens são próprias. O corpo sai do MakeHuman, que é de uso livre (CC0). A posição dos músculos sai do BodyParts3D, uma base de anatomia que aceita uso comercial com crédito (CC BY 4.0). O volume, as fibras, o rosto, as poses, os aparelhos e a luz foram feitos para o Fitmeleon. Nada vem de outro app nem de banco de imagens.
- **Nada atravessa nada.** Antes de virar imagem, cada movimento passa por uma medição: a mão chega na barra, o pé não escorrega, não entra no chão nem na máquina, e o cotovelo e o joelho não dão tranco.
- O crédito ao BodyParts3D é obrigatório. Fica em Configurações, **Créditos**, com a frase que a licença pede.
- **O corpo inteiro acompanha.** O tronco, a escápula, a cabeça, o quadril e o punho se mexem junto com o movimento principal, como em quem treina de verdade. O ombro sobe e gira quando o braço passa da cabeça, e o músculo do ombro torce aos poucos com ele. Na puxada e na remada, o braço começa solto, e a escápula puxa antes do cotovelo.
- **O ritmo é de quem treina:** a força leva perto de 1 segundo, a volta, 1,5 segundo, com uma pausa curta em cada ponta. Quem começa descendo, como o agachamento, desce devagar e sobe mais rápido. Movimentos longos, como o burpee, levam 4,7 segundos.
- Cada exercício tem 31 quadros de ida, e a volta usa os mesmos. Quem quase não sai do lugar, como a panturrilha, tem 16, e os mais rápidos, como o clean, 46. Movimento que não tem volta anda em círculo, sempre para a frente, no ritmo dele: a corrida, a bicicleta, o elíptico, a corda. São 24 quadros, ou mais quando a volta é longa, como na rosca Zottman. No iPhone, as figuras pequenas, como as dos cartões, usam só parte dos quadros, para gastar menos memória. No Android, todas usam os quadros inteiros.
- A primeira pose aparece logo, já nítida, e o movimento sai dela quando os quadros terminam de carregar. A imagem nunca começa borrada. Nas listas aparece um quadro só, parado, para a tela rolar leve. Quem pede menos movimento no aparelho vê a posição final do exercício, parada.
- **O aparelho é uma máquina de verdade:** nada fica solto no ar, e cada peça que se mexe gira em um eixo sem esticar. Na bicicleta, o canote do selim entra no quadro. No elíptico, a barra do pedal vai da manivela da roda ao braço móvel. No simulador de escada, os degraus saem da coluna da frente e somem na base. No supino na máquina, a mão acompanha o arco do braço da máquina: reto, para a frente; inclinado, com o encosto deitado e para cima; declinado, com o encosto deitado, o eixo no alto e para a frente e para baixo.
- As imagens são cinzas, e a cor do músculo é posta na hora. Por isso servem nos dois modos e nos quatro tipos. Ficam em `assets/moves`, `assets/body` e `assets/gear`, dentro do app, e funcionam sem internet. Exercício novo no catálogo precisa da imagem dele, gerada por `ferramentas/manequim`. O mesmo movimento com outro nome, como a barra fixa negativa, usa as imagens do primeiro.

**Treino ao vivo.** É o que abre no botão ▶ de uma ficha de Musculação e em "Treinar sem ficha". O registro à mão continua disponível dentro dele, para quem já treinou. Com um treino de Musculação aberto, a barra em cima das abas leva de volta a ele.

- **Montagem:** a pessoa repete o último treino de musculação ou escolhe os exercícios do mesmo jeito que na ficha. Cada um começa com as séries, a carga e as repetições da última vez. Sem histórico, começa em 3 séries de 10, com a barra vazia (20 kg), 5 kg ou só o peso do corpo. São pontos de partida, não recomendação de carga.
- **Durante:** uma tabela com todos os exercícios, um cartão para cada. Cada linha é uma série, com o que foi feito da última vez, a carga, as repetições e o botão de marcar. Carga e repetições já vêm da última vez, em cinza; ficam brancas quando a pessoa muda ou marca. Carga acima da última vez fica lilás.
- **Marcar:** em qualquer ordem, e tocar de novo desmarca. O exercício da vez tem a borda roxa e, quando ele termina, o próximo sobe para o alto da tela. Dá para adicionar e tirar séries.
- **Mudar a ordem:** segurar o nome de um exercício por um terço de segundo encolhe os cartões em uma lista, com ele na mão. É só arrastar e soltar no lugar. As séries já feitas vão junto. Quem não consegue arrastar usa Subir e Descer nos três pontos do cartão.
- **Bi-set:** na mesma lista, parar com o exercício em cima de outro mostra "Solte para fazer juntos". Os dois viram um cartão só, com as linhas na ordem em que se fazem: 1A, 1B, 2A, 2B. Marcada uma linha, a barra de baixo diz qual é o próximo exercício e a carga, e o descanso só começa quando a volta termina. Tri-set é igual, com três, que é o máximo. O bloco muda de lugar inteiro, e "+ Série" põe uma em cada. Passar por cima sem parar só muda a ordem. Os três pontos do cartão também juntam e separam, para quem não consegue arrastar.
- **Drop-set:** o botão fica ao lado de "+ Série". Abre uma linha embaixo da última série feita, com 20% menos carga, no passo de peso do exercício, e as mesmas repetições. A barra de baixo manda baixar a carga, sem descanso. Dá para mudar os números e repetir, até quatro vezes por série. Se o exercício ainda está no meio, o app pergunta se é agora ou na última série. Drop-set soma no volume, mas não conta como série nova em lugar nenhum do app.
- **Pular o que é sem descanso:** no drop-set, a linha sai e o descanso começa. No bi-set, o descanso começa, e a série do outro exercício continua por fazer.
- **Adicionar exercício:** o botão fica embaixo do último cartão e abre a mesma escolha da ficha. Dá para pôr vários de uma vez. Eles entram no fim da lista, com as séries e a carga da última vez.
- **Na Ilha Dinâmica (iOS 26 ou mais novo):** com o treino começado, sair do app deixa o treino na ilha e na tela bloqueada. Fechada, mostra o boneco do exercício e o relógio. Ao segurar, mostra o exercício da vez, a série, a carga e as repetições com − e +, no mesmo passo do teclado do app, e o botão de confirmar.
  - Confirmar marca a série e começa o descanso, que aparece contando para trás, com **+15 s** e **Pular**. Quando ele acaba, a próxima série volta sozinha. Bi-set e drop-set seguem sem descanso, na mesma ordem da tabela.
  - No cardio, **Começar** liga o relógio e o confirmar termina. Treino pausado mostra **Continuar**. Com tudo feito, pede para abrir o app e concluir: nada é salvo nem postado pela ilha.
  - Funciona com o app fechado: o toque fica guardado no aparelho e entra no treino quando o app acorda. Quem tira o treino da ilha não o vê voltar até o próximo treino.
- **Mudar os números:** tocar na carga ou nas repetições abre um teclado do próprio app, com teclas grandes, vírgula e botões de mais e menos no passo do exercício. Em exercício novo, mudar uma série muda também as de baixo que ainda não foram feitas. Na barra, o teclado mostra as anilhas de cada lado, contando uma barra de 20 kg.
- **No alto:** duração, carga total, séries feitas e o corpo, que ganha cor a cada série marcada. Em tela com menos de 360 pontos de largura o corpo não aparece.
- **Descanso:** começa sozinho ao marcar uma série, com 60 segundos, em uma barra embaixo que esvazia com o tempo e não tapa a tabela. Dá para tirar ou pôr 15 segundos, o que vale para os próximos descansos, pausar tocando no tempo, ou pular. Tocar em Descanso, no cartão do exercício, abre uma roda que gira com o dedo, igual no iPhone e no Android: de 15 segundos a 10 minutos, de 5 em 5 segundos até dois minutos e de 15 em 15 depois. Vale para o treino todo ao tocar em Pronto. O celular vibra no fim, com o app aberto.
- **Recorde:** a palavra "recorde!" aparece escrita à mão no cartão quando uma série marcada passa de todas as cargas anteriores naquele exercício. A primeira vez no exercício não conta.
- **Cardio:** o cartão do aparelho tem um relógio que conta para trás a partir do tempo combinado, com pausar, 1 minuto a menos ou a mais e a distância, opcional. No fim do tempo o celular vibra, e o relógio passa a contar o que vem a mais, até tocar em **Terminei o cardio**. Quem fez sem ligar o relógio toca em Já fiz. Tocar no tempo abre a roda. Só um cardio corre de cada vez; começar encerra o descanso, e pausar o treino pausa o relógio. Fora da vez, o cartão encolhe, mas já dá para começar por ele. Depois de feito, o tempo ainda pode ser corrigido. Cardio não tem descanso, drop-set nem bi-set, e só troca por outro aparelho de cardio. Menos de um minuto não conta.
- **Fim:** o treino só acaba quando a pessoa toca em Concluir. Se faltam séries, um pop-up confirma. O corpo ganha a cor do que foi feito, com volume, tempo, séries (ou os minutos de cardio, se houve) e recordes. Nada é salvo antes de a pessoa tocar em Salvar treino. A duração vai do começo até a última série, sem as pausas, com limite de 10 horas. Dá para corrigir os minutos antes de salvar; aumentar faz o treino começar mais cedo.
- **Minimizar:** a seta do alto, puxar o alto da tela para baixo ou o voltar do Android descem o treino, que continua contando. Ele vira uma barra de vidro em cima das abas, em todas elas, com o tempo, o exercício da vez, um anel com as séries feitas e a lixeira de cancelar. No descanso, a barra mostra quanto falta, enche com o tempo e vibra no fim. No cardio, mostra o relógio dele. Tocar nela sobe o treino de volta. O botão Novo post e as listas abrem espaço para ela.
- **Pausar:** o relógio para, mesmo com o app fechado, e só volta quando a pessoa toca em Continuar treino. Tocar na duração também pausa.
- **Cancelar:** fica no fim da lista de exercícios e na lixeira da barra. Pede confirmação e diz quantas séries se perdem. A ficha continua, para começar de novo.
- **Excluir uma série:** deslizar a linha para a esquerda mostra o botão Excluir; deslizar até o fim exclui direto. O mesmo gesto nos dois celulares. A série leva o drop-set dela junto, e o drop-set sai sozinho. Serve também para a série já feita. Se era a única, o exercício sai do treino. Por alguns segundos dá para desfazer, e tudo volta ao mesmo lugar.
- **Opções do exercício:** os três pontos do cartão abrem o mesmo menu de vidro dos posts. No alto, o nome, o lugar na lista e três botões para a ordem: Subir, Descer e Por último. Subir e Descer não fecham o menu. Embaixo, em grupos: a evolução e marcar as séries; fazer junto ou separar; substituir, pular ou tirar. "Marcar todas as séries" marca as que faltam com os números que estão na tela, que depois podem ser corrigidos. "Por último" põe o exercício no fim da fila. "Pular por hoje" segue para o próximo, guarda as séries já feitas e deixa voltar. "Substituir exercício" abre a escolha já no mesmo músculo, para tocar em um só: o novo entra no lugar, com as séries que faltavam e a carga da última vez. Se o antigo já tinha séries feitas, elas ficam com ele, logo acima. "Tirar do treino" só aparece se nenhuma série foi feita.
- **Atualizar a ficha:** se o treino saiu diferente da ficha, tocar em Salvar treino pergunta antes se ela muda também. Conta o exercício substituído, tirado ou adicionado, a série a mais ou a menos, o drop-set, a ordem e o bi-set. Cada mudança é um cartão, com o desenho do exercício, e a pessoa escolhe quais vão; a ordem e o bi-set vão juntos. "Só por hoje" salva o treino e deixa a ficha igual. O exercício novo só entra se teve ao menos uma série marcada. Pular por hoje, deixar série por fazer ou fazer mais ou menos minutos de cardio não conta como mudança. Treino sem ficha não pergunta nada.
- **Esqueceu ligado:** depois de 20 minutos sem marcar nada, o app pergunta se desconta esse tempo. O cardio com o relógio ligado não conta como parado até o tempo combinado.
- **Interrupção:** o treino fica guardado no aparelho a cada passo. Fechar o app e voltar continua de onde parou. A tela não apaga durante o treino.

**Minhas fichas.** Cada ficha é uma pasta, e a pessoa dá o nome que quiser: "Segunda-feira", "A", "Perna pesada". As pastas de cada tipo têm orelha e marca próprias: halter, relevo do percurso, kettlebell e casa.

- **Pilha:** as pastas sobem uma a uma. A próxima da vez fica na frente, com a cor cheia, os papéis e um botão. As outras aparecem atrás, com o nome e, ao lado, quantos exercícios têm (na corrida, a distância; no crossfit, os movimentos). Se o nome for comprido, é ele que encurta.
- **Próxima da vez:** é a que segue a última feita, na ordem da pilha, e depois da última volta para a primeira. Quem arruma a pilha escolhe também a próxima: o rodízio recomeça da pasta que ficou na frente. Treino sem ficha não muda a vez. A pessoa pode abrir qualquer uma.
- **Quantas:** até sete de cada tipo.
- **Segurar a pasta:** ela se solta da pilha e abre as opções no mesmo menu de vidro dos posts: pôr como a próxima, ordenar, renomear, editar exercícios, ver evolução (só na Musculação), duplicar e apagar. Renomear é no próprio menu, sem abrir outra tela. Na ficha aberta, os três pontos do alto abrem as mesmas opções, menos as de ordem.
- **Excluir puxando:** arrastar a pasta da direita para a esquerda mostra a lixeira com Excluir, sempre por cima da pilha. O toque nela apaga na hora, sem outra pergunta, e o aviso traz Desfazer por seis segundos. Só uma pasta fica puxada de cada vez: tocar nela, puxar outra ou rolar a tela devolve ao lugar. Quem usa leitor de tela tem a ação "Excluir a ficha". Os treinos já feitos com ela continuam no histórico.
- **Mudar a ordem:** segurar e arrastar, sem soltar, leva a pasta para outro lugar da pilha. Em "Ordenar fichas", todas ganham um risco e andam na hora, até tocar em Pronto. Quem não consegue arrastar usa "Pôr como a próxima".
- **Criar e editar:** o "+" oferece nova ficha ou treinar sem ficha. **Salvar** fica no alto, à direita, e **Adicionar exercícios** flutua embaixo, em vidro, perto do dedo. São até 20 exercícios, em ordem. Sem nome, a ficha recebe um sugerido pelo conteúdo. O que não foi salvo fica guardado no aparelho, um rascunho por tipo.
- **A lista da ficha:** uma linha por exercício, com o manequim, o nome, as séries e o equipamento. Tocar abre a folha dele. Segurar abre as opções: editar, fazer bi-set, subir, descer e tirar. Deslizar a linha da direita para a esquerda mostra o botão Tirar; deslizar até o fim tira direto. Só uma linha fica aberta por vez. O risco da direita arrasta na hora; soltar em cima de outro faz bi-set.
- **A folha do exercício:** o manequim no alto, com três botões redondos (Juntar, Evolução e Tirar), os aparelhos em 3D, as séries, as repetições (com as contagens mais comuns a um toque) e o drop-set. O que muda vale na hora, sem botão de confirmar. Trocar o equipamento troca o exercício no mesmo lugar, com as mesmas séries.
- **Cardio na ficha:** só na Musculação. É um item da lista como os outros: entra no fim, com 10 minutos, e a pessoa arrasta para antes, no meio ou depois dos exercícios. Pode ter mais de um, até do mesmo aparelho. A folha dele tem a roda de tempo, de 1 a 180 minutos, de 1 em 1, e a distância, opcional, de 500 em 500 metros.
- **Bi-set e tri-set:** a pessoa marca com quem fazer junto, e um desenho mostra a volta: os exercícios colados e o descanso só no fim. Na lista, um tubo aceso prende os que se fazem juntos, com as letras A, B e C e o aviso "um atrás do outro, sem descanso".
- **Escolher exercícios:** uma lista corrida, com uma linha para cada variação: manequim, nome, equipamento, músculo e a maior carga da última vez. No alto vem o que a pessoa já fez. A busca fica em cima. Embaixo, uma doca de vidro tem os dois filtros, e cada um aceita mais de uma escolha. O filtro abre em um painel de vidro que cresce do próprio botão, com o camaleão na borda:
  - **Equipamento:** barra, halteres, polia, máquina, Smith, kettlebell, elástico e peso do corpo, cada um como objeto em 3D. O escolhido ganha luz por trás, na cor do tipo.
  - **Músculo:** o manequim inteiro, de frente. Arrastar para o lado, ou tocar em Costas, faz ele girar. Uma linha liga cada nome ao lugar dele, e vale tocar no nome ou no músculo.
  - Os dois mostram quantos exercícios há em cada opção, e o alto do painel diz quantos a lista vai ter.
- **Musculação e Cardio:** na ficha de Musculação e no treino ao vivo, um seletor no alto da escolha separa os dois. Em Cardio ficam Esteira, Bicicleta ergométrica, Elíptico, Remo indoor e Simulador de escadas, sem os filtros. A busca acha os dois de qualquer lado.
- **Pôr na ficha:** tocar na linha escolhe. Ela acende, ganha o número da ordem e aparece na doca, ao lado de **Adicionar**, que diz quantos são. Tocar nele na doca tira. O "i" mostra o exercício de perto, com os outros equipamentos e a última vez. O que não existe se cria pela busca.

| Tipo | O que a ficha guarda |
|---|---|
| Musculação | Exercícios, com séries (1 a 12), repetições (1 a 100), bi-set com o de cima e drop-set; e cardio, com minutos (1 a 180) e distância opcional. Pode partir do último treino |
| Corrida | Partes (aquecimento, ritmo leve, ritmo forte, tiro, caminhada, desaquecimento), com vezes e distância |
| Crossfit | Formato (For Time, AMRAP, EMOM ou outro) e movimentos, com o total de repetições, que pode ficar em branco |
| Casa | Rounds (1 a 20) e exercícios, com as repetições de cada round |

- **Abrir:** as outras pastas caem, e a ficha aparece por cima da tocada, sem pasta nenhuma: a lista de exercícios começa logo embaixo do nome. No alto, a evolução (só na Musculação) e os três pontos; ao lado do título, Editar ficha.
- **A tabela da ficha:** na Musculação, cada exercício tem o manequim, o nome, quando foi a última vez e uma tabela com **Série**, **Kg** e **Reps**, uma linha por série, com o que a pessoa levantou da última vez. Série que a ficha pede e ainda não foi feita mostra um traço na carga e as repetições da ficha, em cinza. Exercício sem carga não tem a coluna Kg. O drop-set entra como linha própria, com uma seta no lugar do número. O cardio não tem tabela: é uma faixa com os minutos da ficha e, embaixo do nome, o que foi feito da última vez. Bi-set e drop-set aparecem embaixo do nome. Tocar abre a página do exercício, com o movimento e a evolução. Segurar deixa trocar o equipamento sem abrir o editor. Nos outros tipos, uma linha por exercício ou parte.
- **Evolução da ficha:** só na Musculação. Abre pelo botão de gráfico na ficha e pela opção "Ver evolução", nas opções da ficha. A pasta vira o gráfico: uma barra por treino feito com a ficha, nos últimos seis, com a carga total (soma de carga × repetições), começando do zero, e quanto o último mudou em relação ao primeiro deles. Tocar numa barra abre o treino. Embaixo, a maior carga de cada exercício, do primeiro ao último destes treinos. Sem carga nenhuma, conta repetições. Com um treino só, avisa que falta outro para comparar.
- **Começar:** na Musculação, o treino ao vivo com os exercícios e o número de séries da ficha, com o bi-set e o drop-set já montados. A carga e as repetições vêm da última vez; as repetições da ficha valem na primeira. A carga não fica na ficha. Se houver outro treino aberto, ele só é apagado com confirmação. No Crossfit e em Casa, o registro já preenchido. A ficha de Corrida é um roteiro, sem botão: para gravar, a pessoa usa o botão Iniciar treino.
- **Apagar:** pede confirmação. Os treinos feitos com ela continuam no histórico.
- O app não sugere fichas prontas: isso precisa de um profissional de educação física.

**Iniciar treino.** Na tela de Corrida, o botão **Iniciar treino** fica sempre embaixo das fichas. O celular grava com o próprio GPS, sem internet e com a tela apagada.

- **Escolher o tipo:** a primeira tela pergunta "Qual vai ser hoje?" e mostra Corrida, Caminhada, Pedalada, Trilha e Corrida em trilha, cada uma com o seu caminho em neon. O toque já leva para a tela do GPS, e a seta volta para trocar. A última que a pessoa fez vem marcada.
- **O que muda com o tipo:** o nome nas telas, no aviso do celular e no histórico, e o ícone. A pedalada mostra velocidade em km/h no lugar do ritmo.
- **Nas contas:** todos os tipos ficam na área de Corrida, com a cor azul, e contam para tempo, sequência e calendário. Os quilômetros da semana, do gráfico e da comparação são só os feitos a pé: um passeio de bicicleta esconderia semanas de corrida. Recorde compara só com o mesmo tipo.

- **Antes de sair:** o camaleão procura o sinal. Quando o GPS acha a pessoa, o mapa de ruas toma a tela, com ela no meio, e a folha de baixo mostra a precisão em metros. O app explica para que serve o GPS antes de abrir o pedido do sistema e só pede a localização "durante o uso". Dá para desligar a vibração de cada quilômetro. No Android, a primeira corrida explica como tirar o app da economia de bateria.
- **Contagem:** 3, 2, 1. Tocar na tela larga na hora.
- **Correndo:** o mapa de ruas ocupa a tela, e uma faixa azul em neon marca o caminho feito, com um número por quilômetro (de 5 em 5 acima de 10 km e de 10 em 10 acima de 25 km). O mapa anda com a pessoa; se ela arrastar ou aproximar, ele para, e um botão volta para onde ela está. Na folha de baixo, a distância e as calorias em letras grandes, o tempo, o ritmo médio, a elevação, a elevação média e quanto falta para o próximo quilômetro. A partir do segundo, aparece também o ritmo do quilômetro atual: no primeiro, seria o mesmo número da média. O tempo segue contando com a pessoa parada, e o ritmo médio piora enquanto ela espera. As ruas precisam de internet; a gravação, não. Sem o mapa, aparece o desenho do percurso, e o app tenta de novo a cada 20 segundos.
- **Travar, pausar e terminar:** travada, a tela só responde ao segurar para destravar. Terminar também é segurando; o toque curto pergunta antes. Na pausa, nem o tempo nem o caminho contam, e dá para descartar com confirmação. Sair da tela não para a corrida: o botão da aba mostra como ela está.
- **Se o app fechar:** cada ponto é guardado no aparelho na hora. Ao voltar em até um minuto, a corrida segue; depois disso, ela volta pausada na última notícia do GPS. A pessoa continua ou termina.
- **Se a tela da corrida derrubar o app:** na volta, ela não abre sozinha de novo. A corrida fica pausada, o GPS desliga, e a aba de Corrida avisa e oferece continuar ou encerrar, guardando ou descartando.
- **Calorias ao vivo:** distância × peso × gasto de cada metro naquele ritmo, somados a cada 15 segundos, com a tabela do 2024 Adult Compendium e sem o gasto do corpo em repouso. O ritmo é o meio-termo entre o do trecho e o ritmo médio em movimento, porque em 15 segundos o erro do GPS pesa. Parada, não soma nada. Como referência, 260 m andando com 80 kg dão perto de 12 kcal. É aproximado: não usa subida nem batimentos. O peso vem do cadastro; quem não informou vê um traço, sem pedido durante o treino. A atividade guarda só o gasto médio (`active`), que não depende do peso, para o resumo e o detalhe repetirem o número da tela. As gravadas até 30/12/2026 têm o `met`, com o repouso: ele sai na hora de mostrar, e a caminhada é refeita pela distância e pelo ritmo médio.
- **Parada não soma distância:** o GPS balança mesmo com a pessoa quieta. O app olha os últimos 15 segundos: se a velocidade do meio deles é quase zero, a distância congela até a pessoa voltar a andar, e o escorregão do GPS nesse meio-tempo não conta. Se o celular não informa a velocidade, vale o quanto a pessoa saiu do lugar, e a medida é menos certa.
- **Elevação:** é a soma das subidas, em metros; descida não desconta. A **elevação média** é a altura média do caminho acima do nível do mar. As duas aparecem durante a gravação, no fim e no treino aberto, e as subidas somam em Esta semana.
- **Como a elevação é medida:** pela altura do GPS, que passeia vários metros mesmo no plano. O app a suaviza a cada 100 m (250 m de bicicleta) e só conta a subida que passa de 2,5 vezes o erro informado pelo celular, entre 3 e 15 m. Por isso morrinhos podem sair menores ou ficar de fora. Na pausa, a conta recomeça: elevador e carro não somam. Se o celular não informa a altura em pelo menos metade do caminho, aparece um traço na gravação, e o resumo fica sem os dois números.
- **Nível do mar:** o GPS mede a partir de um modelo matemático da Terra, e no Brasil a diferença até o mar pode passar de 20 m. O app corrige com o dado do próprio celular (iPhone, e Android 14 ou superior). Sem ele, a elevação média sai sem a correção; a soma das subidas não muda.
- **Que ponto conta:** precisão de até 30 m, passo de pelo menos 5 m (12 m sem velocidade) e nunca menor que o erro do GPS, até 20 m; velocidade de até 7 m/s na caminhada e na trilha, 12,5 m/s na corrida e 30 m/s de bicicleta. Sem sinal por um trecho, os dois lados se ligam em linha reta.
- **Fim:** mapa com o percurso, distância, tempo, ritmo, calorias, elevação, elevação média e uma barra por quilômetro, com a mais rápida em branco. "a mais longa!" e "recorde!" só aparecem com outra do mesmo tipo para comparar. A corrida se salva sozinha, só para a pessoa. Sem internet, fica no aparelho e sobe depois.
- **Falta:** trocar o tipo depois de gravar; pausa automática e cartão na tela bloqueada; depois, voz a cada quilômetro, comparação com a última corrida e corrida guiada pela ficha. Depois de salva, o botão Postar abre o Novo post com ela. Também falta a elevação no post e na imagem de compartilhar, e o gráfico de altura do percurso. Quando a importação da saúde existir, a mesma corrida gravada no relógio e no app precisa entrar uma vez só.

**Evolução por exercício.** Conta os treinos de musculação. A aba Evolução mostra os exercícios treinados há menos tempo, com o melhor número do último treino e quanto ele mudou. Tocar abre a página do exercício, que também abre pela ficha, pelo treino ao vivo e pelo detalhe da atividade. O cardio mostra as últimas vezes, com minutos e distância; o gráfico dele fica para depois.

- **Gráfico:** um ponto por treino, nos últimos 12, com linha em neon. Tocar num ponto mostra o dia e a série. O eixo não começa em zero e traz os valores escritos.
- **Medidas:** carga (a maior do treino), 1RM estimado e volume (soma de carga × repetições). Exercício feito sempre sem carga mostra repetições: a maior série e o total do treino.
- **1RM estimado:** fórmula de Epley, carga × (1 + repetições ÷ 30), arredondada de meio em meio quilo, só com séries de até 12 repetições. A tela avisa que é uma conta, não um teste nem uma carga para tentar sem ajuda.
- **Recorde:** passar de tudo o que veio antes naquela medida. A primeira vez e o empate não contam. No gráfico, o ponto é branco, com legenda.
- **Seus melhores:** o maior número de cada medida, com o dia.
- **Últimos treinos:** as séries de cada dia, com barra proporcional a carga × repetições. O dia abre o treino.
- Exercício escrito pela pessoa também tem evolução, sem manequim.

**Registro**

| Modalidade | O que a pessoa informa |
|---|---|
| Todas | Nome (opcional), dia (hoje até 6 dias atrás) e duração |
| Musculação | Exercícios e, em cada um, séries com repetições e carga. Carga vazia é peso do corpo |
| Crossfit | Formato, movimentos com o total de repetições, resultado, RX ou adaptado e se foi recorde |
| Casa | Exercícios com o total de repetições, rounds (opcional) e calorias, se souber |

- **Sugestões:** ao digitar um exercício, aparecem primeiro os que a pessoa já usou e depois os da biblioteca, cada um com o manequim. Vale digitar o músculo, o equipamento ou o nome em inglês ("bench press" acha os supinos). O exercício escolhido mostra o manequim, e o toque nele abre a página do exercício.
- **Rascunho:** fica guardado no aparelho até salvar ou limpar, um por modalidade.
- **Falha ao salvar:** o treino continua na tela. Salvar de novo grava no mesmo registro, sem duplicar.
- **Salvar e compartilhar:** salva e abre Compartilhar treino. O botão some com o teclado aberto.

### Dieta

Aprovada em vídeo em 31/12/2026. Laranja vivo, sem marrom.

**A tela, de cima para baixo**

- A barra do dia, igual à de Treinos: as setas voltam aos dias anteriores, e tocar no dia abre o calendário.
- Quatro círculos em uma barra de metal: **Calorias, Proteína, Carboidrato e Gordura**, com o que já foi comido e a meta. As metas são as do cadastro (`src/nutrition/needs.ts`). Sem os dados do corpo, os círculos só somam.
- **Minhas refeições:** pastas empilhadas, com nome e horário. Ficam na ordem do horário, da mais cedo em cima à mais tarde embaixo. **Aberta fica a da hora:** a que falta comer com o horário mais perto de agora. Perto das 7h30 abre o café da manhã com o Comi; perto do meio-dia, o almoço, sem a pessoa tocar em nada. Comeu, abre a próxima. Em outro dia, abre a primeira que falta. A aberta mostra a comida em colagem; as outras, em miniatura. O botão **Comi** fica embaixo do nome, com a comida livre ao lado, e, com mais de uma opção, pergunta qual. Ao lado, **Escanear** e **+** (comi outra coisa ou nova refeição).
  - As pastas funcionam como as fichas de Treinos (`src/components/pile.tsx`, a mesma peça nas duas abas). **Segurar** abre as opções: comi essa, comi só uma parte, nome e horário, duplicar e apagar. **Deslizar para a direita**, nas pastas fechadas, mostra Comi (ou Desfazer, na que já foi comida), e **deslizar para a esquerda** mostra Excluir. Aqui não se arrasta para ordenar: a ordem é a do relógio, e para mudar uma refeição de lugar muda-se o horário dela.
  - As pastas só entram subindo na primeira vez que a aba abre. Trocar de dia não anima nada. Abrir uma refeição também não: as pastas ficam no lugar, e já estão lá na volta.
- **O que comi:** cada alimento do dia, com a quantidade e as calorias, separado por refeição; o que ficou fora delas vai em **Fora das refeições**. Tocar acerta a quantidade, e deslizar exclui.
- **Cards** em duas colunas, os mesmos em Treinos e na Dieta: Passos, Sequência e, embaixo de Passos, **Água**. O botão soma 250 ml. Tocar no resto do cartão abre 250 ml, 500 ml e 1 litro prontos, e o campo para digitar os ml. O teclado só abre quando a pessoa toca no campo.

**Com plano e sem plano**

| | Grátis | Plus, PRO e donos |
|---|---|---|
| Refeições | As da rotina, **vazias**: ela monta | Vazias, com o convite do Leon em cima de Minhas refeições: um campo de conversa de borda acesa, em que ele puxa assunto. Tocar abre a conversa, e a IA monta duas opções para cada refeição |
| Leon e as dicas | Não aparecem | Com a dieta vazia, dentro do convite. Depois, em pé no primeiro círculo; tocar nele muda a dieta. Ele fala pelo relógio e pelas refeições que a pessoa cadastrou: meia-noite é "boa noite", com o horário do café dela; na hora, "tá na hora: almoço". Passando da meta de calorias (com 3% de folga), ele avisa quanto: "passou 200 kcal da meta" |
| Dietas pela IA | Não | 4 novas por mês, e cinco mudanças para cada uma (20) |
| Foto do prato | Não | 20 por mês no Plus, 40 no PRO |
| Lista de alimentos, marcas, trocas, código de barras e água | Sim | Sim |

Sem plano, um convite do **Fitmeleon Plus** fica embaixo das refeições. Em Treinos, quem não tem o PRO vê o do **Fitmeleon PRO**. O nome do plano usa a letra da marca. Tocar mostra as [vantagens](#vantagens-dos-planos), com **em breve**: a venda não existe, e nada é cobrado. Se o plano acaba, a dieta que já está lá continua da pessoa.

**Montar com o Leon** (aprovada em vídeo em 01/01/2027). Uma pergunta por tela, com o Leon andando em cima da barra de progresso, e um prato que se enche com o que a pessoa escolhe. Toda pergunta tem respostas de toque, um campo para escrever e **Pular** (`src/app/conversa.tsx`, `src/nutrition/talk.ts`):

1. **O que não pode faltar?** Nove comidas em foto. Quem não pode com uma vê outra no lugar.
2. **E o que você não come?** O Leon come o que ela recusa. Recusou peixe, ele pergunta do camarão.
3. **Gosta de fruta?** Depois do almoço, só no lanche ou não gosto.
4. **E um chocolatinho?** Depois do almoço, depois da janta ou não precisa, conforme as refeições que ela faz. Não aparece para quem não pode com leite.
5. **Como é o seu dia?** Marmita, na hora ou fora, e a chave Quero gastar pouco.
6. **Quer pedir mais alguma coisa?** Só escrever, e o botão que monta.

**A espera** (`src/components/diet/talk/hunt.tsx`, aprovada em vídeo em 01/01/2027). O Leon fica em pé em uma pasta aberta, caça com a língua a comida que passa, pega a cor dela e joga na pasta. Ele passa por todas as refeições no mesmo ritmo, com três comidas em cada uma, sem ficar parado no café da manhã enquanto a IA pensa. A pasta vai para a fila de baixo e só ganha o certo quando a IA termina aquela refeição: aí as comidas de verdade entram, e as que só passaram saem. Se ele terminar a volta antes da IA, começa outra; se a IA terminar antes, ele pega uma ou duas comidas em cada pasta que falta. Por isso a animação serve para qualquer demora e mostra o andamento real. O que a pessoa disse que não come passa em uma refeição que levaria aquilo, e ele recusa ("cebola, não!" no almoço, "leite, não!" no café), no máximo uma vez por pasta; com alergia ninguém brinca: ela não aparece. No fim, as pastas e o Leon pulam para os lugares deles na aba Dieta. Em **O que você quer mudar?** é a mesma cena, com uma pasta só. Com **Reduzir movimento**, nada voa: as pastas enchem e fecham paradas.

O servidor avisa assim que recebe o pedido: sem esse aviso em 20 segundos, a tela diz que ele está fora do ar e oferece a dieta pronta. Cancelar ou pedir de novo interrompe o pedido anterior. O cadastro já tem objetivo, metas, refeições, restrições e alergias, e o Leon não pergunta de novo. A dieta nova fica nas refeições que a pessoa tem na rotina. As respostas ficam em `private/diet`, e refazer a conversa começa delas.

**Montar de novo é outra dieta.** Mesmo com as mesmas respostas, os pratos mudam: o pedido leva as comidas da dieta atual, a IA é orientada a trocar a proteína e o acompanhamento de cada refeição (arroz e feijão podem continuar) e o servidor confere. Se mais de um quarto das opções repetir um prato, ela tenta mais uma vez. Quem pede outra dieta em **O que você quer mudar?** também recebe todos os pratos novos. A dieta pronta, sem a IA, começa pelos pratos que a pessoa ainda não tinha.

**A opção que a pessoa fez fica.** O que ela põe em **Adicionar opção** (montada do zero ou a pronta que escolheu) e a opção vazia que ela enche à mão são dela (`own`, em `private/diet`). Refazer a dieta, com ou sem a IA, muda só as outras: as dela continuam no fim da refeição, iguais, com lugar garantido entre as 5. Em **O que você quer mudar?**, a opção dela aceita a troca pedida ("troca o feijão por batata"), mas não some nem vira outro prato. Em **Menos refeições**, sai primeiro, sem a IA, uma que não tenha opção dela. Só ela exclui.

**Como a IA monta** (`ponte/dieta.ts`): cada refeição tem as suas comidas. Café da manhã não leva arroz, feijão nem bife; almoço não leva pão, aveia nem iogurte; fruta no almoço, só se a pessoa pediu, e no jantar, nunca para completar calorias; lanche não é prato de almoço. Porções normais, repartidas pelo dia, sem repetir a mesma carne em tudo. Comida fora do lugar só entra se a pessoa pediu por escrito. **O servidor confere tudo antes de responder:** o que ela não pode nem chega à IA, e a resposta com alimento proibido, no lugar errado ou acima da porção máxima é corrigida. Se não der para aproveitar, a IA tenta mais uma vez, sabendo o que errou. No aparelho, as alergias são conferidas de novo e as porções são acertadas para fechar calorias, proteína, carboidrato e gordura do dia, mirando até 5% de diferença em cada um (`src/nutrition/fit.ts`). Quando as porções normais não bastam, como em metas altas, entra um alimento comum que combine com a refeição. Restrições muito apertadas podem impedir de chegar nisso.

**Mudar:** tocar no Leon abre **O que você quer mudar?**, com as opções de toque (sem frango, mais barata, rápida de fazer, sem leite, mais comida à noite, menos refeições, outras comidas) e o campo de escrever ("troca o feijão da janta por batata"). Antes de valer, aparecem a comida antiga e a nova, com as calorias. Só muda o que foi pedido: nomes, horários, marcas e alimentos que a pessoa cadastrou ficam.

**Sem a IA** (fora do ar, limite do mês ou sem internet), ela pode usar uma dieta pronta, montada no aparelho por modelos (`src/nutrition/diet.ts`), já sem o que recusou. É sugestão, não prescrição, e os modelos e as instruções da IA precisam da revisão de um nutricionista (CRN).

**O que vai para a IA:** as metas do dia (calorias e macros), as refeições com o horário, o que ela não come, sem dizer se é alergia ou gosto, e as respostas. Ao mudar ou montar de novo, também a dieta de hoje. Não vão nome, e-mail, peso, altura, idade nem os alimentos que ela cadastrou. O pedido passa por `dietAsks/{uid}`, com plano em dia. Antes do primeiro envio, da dieta ou da foto, o app diz o que vai e pede a autorização, uma vez só. Ela fica em `consents` (`purpose: ia`), a regra do banco confere, e a chave **Usar inteligência artificial**, em Configurações → Privacidade, retira. As versões antigas do app ainda passam com o aceite da Política de 01/01/2027. A resposta volta em `dietAnswers/{uid}`, e os dois são apagados. Só conta no mês o que chegou à pessoa.

**Antes de montar** (`src/nutrition/care.ts`). O app pergunta se a pessoa está grávida ou amamentando, tem doença que muda o que pode comer ou tem ou já teve transtorno alimentar. Com um sim, ele não monta nem muda a dieta com o Leon, indica um nutricionista, e a resposta não é guardada. Com "Nenhuma destas", guarda só a data e pergunta de novo depois de 180 dias. Montar à mão continua liberado.

**Estilo, restrições e intolerâncias** do cadastro valem em tudo: refeições prontas, trocas, dieta refeita e avisos na busca, no código de barras e na foto. Low-carb muda as metas. Enquanto essas respostas não carregam, nada vem pronto. A IA da dieta só recebe a lista do que a pessoa pode comer, e o app confere cada alimento de novo antes de mostrar.

**A rotina** (`src/nutrition/routine.ts`). O cadastro pede **Fale sobre a sua rotina** e já traz café da manhã, lanche da manhã, almoço, lanche da tarde e jantar, com horário. Tocar em uma muda a hora e o nome, o X tira e **Adicionar refeição** põe outra, até 8. Fica salva, e a dieta e o Leon partem dela. Depois, a rotina e as refeições da aba Dieta são **uma lista só**: mudar nome ou horário, adicionar ou excluir em **Meus dados → Minha rotina** ou na Dieta vale nas duas, com **Desfazer** ao excluir. Pôr na rotina uma refeição que já existe com o mesmo nome muda a hora dela, sem repetir. Os lembretes seguem o mesmo horário. Quem se cadastrou antes começa com os horários comuns das refeições que disse.

**Refeição, opção e alimento**

- Cada refeição tem até 5 opções. **Deslizar a opção** para a esquerda mostra Excluir; até o fim, exclui direto. O aviso tem Desfazer. Dá para mudar nome e horário, adicionar e excluir. **Nova refeição** mostra só o que falta no dia, em botões baixos de duas colunas com o símbolo inteiro da refeição, e a hora. **Dar outro nome** troca as fichas por um campo de escrever.
- **Uma refeição a mais** em uma dieta já montada, para quem tem plano: o app pergunta "Reorganizar com a ceia?". **Reorganizar a dieta** refaz as porções de todas as refeições, no aparelho e sem gastar mudança da IA, para o dia continuar na meta; as comidas, as marcas e o que a pessoa cadastrou ficam, e o aviso tem Desfazer. **Só adicionar** não mexe nas outras (`rebalanced`, em `src/nutrition/diet.ts`).
- **Uma refeição a menos**, excluída na Dieta ou em Minha rotina: para quem tem plano e a dieta montada, o app pergunta "Atualizar a dieta sem a ceia?". **Atualizar a dieta** refaz as porções das outras para o dia voltar à meta; **Só excluir** não mexe nelas. Fechar a pergunta não exclui. Nos dois casos a refeição sai da dieta e da rotina, com Desfazer. Refeição vazia, ou sem plano, sai sem pergunta.
- A opção mostra a comida em colagem, os quatro números e os alimentos. O círculo de cada alimento marca só ele: dá para anotar uma parte da refeição. Tocar em um abre a quantidade em medida caseira (fatia, colher, unidade) ou em gramas, a marca e as trocas. Tocar na foto do alimento abre ela grande; tocar de novo fecha. **Deslizar o alimento** para a esquerda mostra Excluir, e para a direita, **Trocar**; até o fim, faz direto. Trocar abre a lista de alimentos, que começa pelos que dão as mesmas calorias; o escolhido entra no mesmo lugar, e o aviso tem Desfazer. Nessa tela, voltar puxando é só a partir da borda.
- **Trocar por:** quatro opções rápidas e **Mostrar mais**, em lista. São alimentos do mesmo papel (carboidrato por carboidrato, proteína por proteína), já na quantidade que dá as mesmas calorias.
- Alimento que bate em uma alergia ou restrição da pessoa vem com aviso.

**As fotos dos alimentos** são de verdade, recortadas como adesivos: só a comida, sem prato, com contorno branco e sombra leve. O que se compra embalado aparece na embalagem (ketchup, mostarda, maionese, azeite, requeijão, whey, pão de forma): é modelada em 3D, com o nome do produto e sem marca. **Quando a pessoa escolhe a marca, aparece a embalagem dela**, em foto do Open Food Facts: Ninho no leite em pó, Itambé, Nescau. A escolha da marca mostra a embalagem de cada uma. A foto é sempre do produto inteiro, reto, de frente e sozinho: sem mão, prateleira ou pedaço cortado. Marca sem foto assim usa a imagem comum. **Tocar na foto** abre ela grande, na resolução da foto original (até 900 pontos); as que só existem pequenas abrem menores, em vez de borradas. As fontes e as licenças estão em `ferramentas/alimentos/fotos/`, e os créditos, em Configurações → Créditos.

**A lista de alimentos** tem 514 nomes simples, um por alimento: há um só "Pão de forma", e a marca se escolhe ao tocar. Os valores vêm da TACO. O que ela não tem, ou só tem cru, vem do USDA ou dos rótulos brasileiros (Open Food Facts), de onde saem também os das marcas. Refrigerante, hambúrguer e sardinha em lata usam o rótulo mesmo estando na TACO, porque a receita mudou ou a tabela conta o óleo da lata. A fatia de muçarela, de queijo prato e de provolone tem 30 g, e a fina, 15 g; a colher de sopa de óleo, 12 g. **Cada marca usa a porção do rótulo dela:** o chocolate em barra conta 25 g, o M&M's tem punhado, pacote e unidade de 1 g, a barra da Bold tem 60 g, o whey da Max Titanium, 40 g, e a lata do TNT, 269 ml. Trocar de marca leva à porção comum da nova; se a pessoa escolheu outra quantidade, as gramas ficam. Ver `ferramentas/alimentos/LEIA-ME.md`.

**Escanear**

- **Código:** procura na nossa lista (6.106 códigos), sem internet. Produto que não está nela, a pessoa cadastra uma vez com o que diz o rótulo.
- **Foto do prato:** a foto tirada aparece na tela, com o botão **Pode analisar?** e **Tirar outra**. Só depois ela é enviada. A IA diz os alimentos, o peso de cada um e **de quanto a quanto** pode ser, e pergunta o que a foto não mostra ("Foi com azeite?"). Quando só dá para ver o pão, a tapioca ou o wrap, o app pergunta "Vi um pão francês. O que tem dentro?", com os recheios comuns que a pessoa pode comer, **Outro**, para escrever, e **Nada**. A pessoa acerta o que quiser antes de anotar: tocar em um alimento muda a quantidade, **Não é isso** troca por outro com o mesmo peso, começando pelos que a IA pode ter confundido, e **Faltou algo** acrescenta o que ela não viu. Sem reconhecer o corte, a IA diz só "Carne bovina", e não chuta alcatra. É estimativa: gordura do preparo e o que está por baixo não aparecem em foto.
- O que bate em uma intolerância ou restrição da pessoa vem com aviso, nos alimentos e nas perguntas. As alergias dela não são enviadas à IA: quem confere é o app.
- A foto vai menor e sem os dados da câmera, em `plates/{uid}`, só com plano em dia e com a autorização da IA. A foto só sai do celular depois de **Pode analisar?**. O servidor responde em `plateAnswers/{uid}` e apaga a foto. Só conta no mês a foto que volta com comida: erro, foto sem comida e desistência não gastam. Para isso não virar brecha, o servidor aceita até 20 fotos sem comida por pessoa em um dia. O app não diz o nome da empresa da IA: a Política fala em "provedores de inteligência artificial".

### Compartilhar treino
A imagem do resultado, para a pessoa pôr em cima da própria foto e postar onde quiser. Vale para os quatro tipos e para os outros esportes, na cor de cada um.

- **Onde abre:** no treino aberto e no fim da corrida, em Compartilhar, ao lado de Postar; e em Salvar e compartilhar, no fim do treino ao vivo e no registro. Depois de salvar, voltar leva para Treinos.
- **Sem fundo:** imagem PNG transparente, só com o treino. O quadriculado da tela mostra o que é transparente e não sai na imagem.
- **Com minha foto:** a pessoa escolhe da galeria ou tira na hora, arrasta o treino e muda o tamanho com dois dedos. Sai uma imagem de 1080 × 1920, o tamanho dos Stories.
- **Oito modelos**, em miniatura embaixo. Deslizar a imagem sem fundo também troca de modelo:

| Modelo | O que mostra |
|---|---|
| Lista | Logo no topo e três números empilhados. É o que abre primeiro |
| Limpo | Percurso ou desenho do esporte, número principal e dois menores |
| Faixa | Tarja escura com a logo, o nome e os números |
| Resumo | Cartão branco com cada quilômetro, exercício ou movimento |
| Neon | Percurso, corpo com os músculos do treino ou kettlebell, aceso na cor do esporte |
| Números | Nome e números em coluna, com o fio de neon ao lado |
| Cartão | A ficha do app, inclinada |
| Moldura | Contorno em neon em volta da foto, com os números embaixo |

- **Nome ou Ícone:** nos oito modelos, a pessoa escolhe entre a logo escrita e só o ícone do app, o rosto no halter. Abre em Nome.
- **Logo:** a de neon, em todos. No Resumo e no Cartão ela fica em uma faixa escura, embaixo.
- **Letra branca ou preta:** botão "Aa", na Lista, no Limpo e nos Números. Os outros têm fundo ou cor próprios.
- **Salvar** guarda na galeria. O app pede só para salvar, nunca para ver as fotos. **Compartilhar** abre a lista de apps do celular. Nada é postado sozinho.
- **Sem percurso:** a corrida usa o desenho do esporte no lugar.

### Evolução
É o destino de "Ver todo o seu progresso". Um painel: o número mais importante no alto, as 12 colunas, um cartão por esporte e, rolando, recordes, músculos, o que treinar, peso e exercícios. A luz do alto tem a cor do último treino de hoje; sem treino, é verde. Não repete o Resumo (semana e sequência) e não tem o botão de Novo post.

- **Período:** botão no canto do alto, com 4 semanas, 12 semanas ou 12 meses e a data em que cada um começa. Muda a tela toda, menos O que treinar e a Evolução por exercício. Semanas de segunda a domingo e meses do calendário, sempre contando os atuais.
- **Tempo de treino:** o total do período, em quantos dias, e quanto mudou sobre o período anterior. Enquanto não dá para comparar, mostra a média por semana, que conta a partir do primeiro treino da pessoa.
- **Doze colunas:** semanas ou meses, empilhados por esporte, em horas. Em 4 semanas, as oito primeiras são de antes do período e ficam apagadas. De baixo para cima: Musculação, Crossfit, Corrida e Casa, para o roxo e o azul não se encostarem. Tocar numa coluna mostra o tempo dela e de cada esporte; tocar de novo volta ao total.
- **Cartão por esporte:** a medida dele (quilos, quilômetros, WODs ou minutos), quanto mudou e o caminho das 12 colunas. Tocar mostra só ele no número e no gráfico; "Ver todos" volta. Só aparece o esporte treinado no período ou no anterior. Quem só pedala vê os quilômetros da bicicleta; para quem também corre ou caminha, a pedalada fica fora da soma.
- **Comparação:** o período anterior para no mesmo dia da semana (ou do ano) que hoje, para a semana pela metade não ser comparada com uma inteira. Só aparece quando o histórico cobre os dois períodos; antes disso, a tela diz quanto falta. Distância e carga aparecem em porcentagem; o resto, e o que sairia de quase nada, em diferença. Sem verde nem vermelho: treinar menos pode ser o plano.
- **Recordes:** maior carga de cada exercício (ou repetições, sem carga), a mais longa de cada tipo (corrida, caminhada, pedalada, trilha e corrida em trilha) e WOD marcado como recorde, se batidos no período. Mostra o ganho sobre a marca de antes. A primeira vez não conta. A conta é feita na hora, como na página do exercício.
- **Músculos:** em quantas séries de musculação cada músculo trabalhou no período, como principal ou ajudando, no corpo e em barras. Diz também quais ficaram sem série. Tocar num músculo leva aos exercícios dele. É um retrato do que foi feito, não uma recomendação.
- **O que treinar:** o corpo em linhas, de frente e de costas, com cada músculo na cor do cansaço dele agora, e até três recomendações. Tocar num músculo mostra quando ele treinou, o descanso recomendado e quanto falta. Aparece para quem já tem algum treino.
  - **Cores:** vermelho é fadigado, a primeira metade do descanso; amarelo, em recuperação, a segunda metade; azul, recuperado; verde, enfraquecido, com 7 dias ou mais sem treino. A legenda diz o nome de cada uma.
  - **Descanso:** depois de um treino cheio, 3 dias para quadríceps, posterior da coxa, glúteos, costas, lombar e peito, e 2 dias para os outros. Treino cheio é o de 6 séries do músculo, 10 km a pé, um WOD ou um treino e meio em casa; menos que isso pede menos descanso, na proporção. O músculo que só ajuda conta metade, a caminhada conta um quarto da corrida, e a bicicleta, um terço ou menos. Treinar antes da hora soma o que ainda faltava, até o descanso cheio.
  - **Recomendações:** primeiro os músculos em falta, dos grandes para os pequenos e do mais esquecido para o mais recente; depois, os que descansaram há mais tempo. Nunca um que ainda descansa. Tocar abre os exercícios dele. Com tudo descansando, diz qual fica pronto primeiro.
  - **É uma estimativa** pelo que a pessoa registrou, e a tela diz isso. Os tempos precisam da revisão de um profissional com CREF antes do lançamento.
- **Peso:** cartão com o aviso "Só você vê", o último valor, quanto mudou desde o primeiro do período e a linha. Em 4 semanas, um ponto por dia registrado; em 12 semanas e 12 meses, a média da semana ou do mês. A altura da linha vale pelo menos 3 kg, para uma variação pequena não parecer uma queda. Sem cor de bom ou ruim. Aparece também para quem ainda não treinou.
- **Evolução por exercício:** fecha a tela. As regras estão em Treinos.
- **Sem treino:** o gráfico vazio, com o caminho para a aba do treino.
- **Fica para depois:** ritmo da corrida no tempo, melhores tempos de 5 e 10 km, calendário, metas do mês e postar o recorde; medidas do corpo e meta de peso no gráfico; e passos, sono e peso da balança, que dependem da conexão de saúde.

### Peso
Aberta em "Registrar peso", na Evolução.

- **Autorização:** quem pulou os dados do corpo ao criar a conta autoriza aqui, antes de qualquer número. Sem autorização, nada é pedido nem guardado.
- **Registro:** um por dia, de hoje até 6 dias atrás, digitando ou na régua, de 0,1 em 0,1, na unidade escolhida no onboarding. A régua começa no último peso. Aceita de 35 a 250 kg.
- **Seus registros:** cada um com a diferença para o anterior. Tocar corrige, mesmo os antigos; a lixeira pede confirmação e apaga. O peso informado ao criar a conta é o primeiro da lista e também pode ser apagado.

### Conexões
O desenho está em `docs/desenhos/conexoes.html`. Cabos de neon ligam cada fonte à logo; o cabo acende quando ela está ligada, e uma luz corre por ele.
- **Cartão do celular:** no iPhone, Apple Saúde, com Passos e Calorias; sem acesso nesta instalação, o contador do iPhone. No Android, de qualquer marca, o contador de passos.
- **Hevy:** a folha ensina a exportar, e a pessoa escolhe o arquivo de treinos (CSV). Antes de gravar, o app mostra quantos treinos achou, o período e quantos exercícios reconheceu. Tocar nesse número abre a lista: primeiro os não reconhecidos, depois os reconhecidos com o nosso nome. Dá para trocar qualquer um; o que ficar sem par mantém o nome do Hevy. O arquivo é lido no aparelho e não é guardado.
- **Importar de novo** só traz os treinos que faltam. **Apagar importados** tira todos os que vieram do Hevy.
- **Strava e Garmin:** Em breve (seção 7).

### Conexões de saúde
**Passos e calorias: pronto.** Conectar abre a tela de verdade do celular, sem nenhuma tela do Fitmeleon antes: a do Apple Saúde no iPhone e a do contador de passos no Android. Dá para conectar pelo cadastro, pelo cartão Passos, pelo cartão do Perfil, pelas Configurações e, no iPhone, pelo mostrador de Calorias. O resultado vem em um aviso curto no alto.

**Nas Configurações,** a seção **Passos e calorias** mostra os passos de hoje em destaque, com a fonte, e tem uma chave para cada coisa:
- **Apple Saúde** (iPhone): Passos, Calorias dos treinos e um atalho que abre o próprio app.
- **Contador do iPhone** ou **Contador do celular:** o contador de passos do próprio aparelho. No Android, é a única chave, e a seção se chama só **Passos**.
- **Instalação sem acesso:** o `.ipa` assinado com conta grátis da Apple não traz a permissão do Apple Saúde. O app percebe isso sem abrir nenhuma tela, troca as chaves dele por uma linha que explica o motivo e deixa o contador do iPhone. Só a assinatura com a conta paga de desenvolvedor resolve.
- No iPhone, os passos vêm de uma fonte por vez: ligar uma desliga a outra. Ligar uma chave abre a tela do celular; se a pessoa não liberar, a chave volta.

O app tenta a primeira fonte; se ela não servir naquele aparelho, abre a segunda no lugar:

| Celular | Primeira fonte | Segunda |
|---|---|---|
| iPhone | Apple Saúde, que já junta o iPhone e o relógio sem contar duas vezes | O contador do próprio iPhone, que guarda sete dias. Funciona até no app instalado sem conta paga da Apple |
| Android, de qualquer marca | O contador do próprio celular | Não há |

**O Health Connect fica fora da primeira versão.** O app não pede nenhuma permissão dele. Assim, a Play Store não precisa analisar esse pedido antes de publicar. Depois de o app estar no ar, decidimos se ele volta (seção 7).
- **O que falta no Android sem ele:** os passos do relógio e do Samsung Health e as calorias medidas pelo relógio.
- **Quem já tinha ligado o Health Connect** em uma versão de teste: ao abrir a nova, o app encerra aquela autorização em `consents`, e o cartão Passos volta a mostrar "Conectar".

- **Contador do próprio celular no Android:** módulo do projeto, em `modules/step-recorder`, sobre o contador dos Serviços do Google. Conta com o app fechado, não pede conta do Google e guarda dez dias. Só conta a partir do momento em que a pessoa liga. Aparelho sem os Serviços do Google ou sem sensor de passos fica sem o número.
- **Consentimento:** o texto do que o app lê aparece no cadastro e, no iPhone, dentro da própria tela do Apple Saúde. Nas Configurações, o nome de cada chave diz o que é lido. Fica registrado em `consents` (`purpose: 'saude'`, com as categorias `steps` e `calories` e as fontes), e a leitura só começa depois desse registro. Desligar registra a retirada e para de ler na hora. Quem liberou no cadastro já chega com tudo ligado.
- **Onde ficam os números:** só no celular. O app lê na hora de mostrar e não grava passos nem calorias da saúde no banco. Eles não entram em post nenhum.
- **Sem dados:** a Apple não informa ao app se a leitura foi negada. Quando nada chega, o destaque dos passos diz "Nada chegou hoje" e ensina o que conferir.
- **Fica para depois:** salvar no Apple Saúde os treinos feitos no Fitmeleon e importar atividades de outros apps. Publicar sozinho não entra: a pessoa sempre toca em Postar.

**Falta:** os outros grupos do protótipo, cada um com a sua chave quando o app passar a usar o dado: Distância e rotas, Frequência cardíaca, Peso e medidas, Sono. O cadastro só pede o que já é usado.

### Telas que faltam desenhar
- Comentários, notificações e splits no detalhe da atividade
- Editar perfil, configurações, denunciar e bloquear
- Estados de carregando, vazio, sem internet e erro

## 4. Regras de funcionamento

As medidas do gráfico e os critérios das medalhas vêm do protótipo. As outras regras desta seção são **Proposta**.

### Esta semana e gráfico
A semana vai de segunda a domingo, no fuso da pessoa. O gráfico tem 12 pontos, e o último é a semana atual.

| Modalidade | Três números | Medida do gráfico |
|---|---|---|
| Corrida | Distância a pé, tempo, elevação | km a pé |
| Musculação | Volume, tempo, séries | quilos |
| Crossfit | WODs, tempo, recordes | WODs |
| Casa | Treinos, tempo, calorias | minutos |
| Esportes | Vezes, tempo, quantos esportes diferentes | minutos |

Volume é a soma de repetições × carga de todas as séries, com as do drop-set.

**Recorde de carga (Proposta):** vale quando a carga passa a maior já registrada naquele exercício em treinos anteriores. Só a série mais pesada do treino leva o selo, e a primeira vez no exercício não conta. No crossfit, a própria pessoa marca o recorde. O selo é decidido ao salvar: apagar um treino antigo não refaz os selos dos outros.

### Sequência
- **Dias seguidos:** o número ao lado da chama. Cada dia com pelo menos um treino soma um. O dia de hoje ainda sem treino não quebra a contagem; um dia que termina sem treino zera, inclusive o de descanso.
- **Recorde:** a maior série de dias que a pessoa já fez, no cartão do Perfil.
- **Refeição não conta** para a sequência.
- **Onde é calculado:** por enquanto no aparelho, a partir das 1.000 atividades mais recentes da própria pessoa. Os totais vistos por outras pessoas e as medalhas serão do servidor (etapa 4).
- **Grade do mês:** cada dia recebe a cor do treino. Com dois treinos no dia, vale o mais longo. Hoje tem borda branca.

**A tela da Sequência.** Cheia, com a chama, o número de dias seguidos, os sete dias da semana na cor e no ícone de cada treino, uma frase curta e Continuar.

- **Quando abre sozinha:** depois de salvar um treino que faz a sequência crescer, na musculação, no registro à mão ou no fim da corrida. A festa inteira aparece no primeiro treino da semana, quando a chama nasce do zero e nos dias marcantes: 7, 14, 30, 50, 100, 200 e 365. Nos outros dias vem a versão curta: a chama se forma no lugar, o número rola e o dia acende. O segundo treino do mesmo dia não abre nada.
- **A festa:** a faísca do treino, na cor do tipo, passa voando, e o camaleão pega com a língua. A cor desce pelo corpo, a pele racha, a luz sai pelas frestas e ele estoura. O fogo líquido se junta até tomar a forma da chama, o número rola do dia anterior para o novo, e o cartão da semana sobe.
- **O dia que acende,** nas duas versões: uma brasa salta da chama e cai no lugar do dia, que fica em brasa. Dali salta a ficha do dia, em três dimensões: sobe girando, esfria até a cor do treino, mostra o ícone no alto e bate no lugar. Com o baque, a barra afunda, os vizinhos pulam um depois do outro, saem lascas nas cores dos treinos e a faixa de fogo escorre do dia anterior até ele.
- **A faixa de fogo** liga os dias seguidos da semana.
- **O número** fica fora da chama e forma uma peça só com o texto, "12 dias seguidos", centrada embaixo dela. O texto vai em duas linhas, da altura do número.
- **Sons:** próprios do Fitmeleon, feitos em código. A faísca, o gole, a pele rachando, o estouro, o número rolando e a ficha girando têm cada um o seu, e o baque dela fecha com um toque de conquista. Só tocam depois de um treino ou ao rever a festa; quem só abre a tela não ouve nada. Não param a música da pessoa e respeitam o modo silencioso do iPhone.
- **Sem fazer esperar:** um toque em qualquer lugar pula para o fim, e só a conquista toca. Tocar na chama mostra a festa de novo.
- **Pelo cartão em Treinos ou no Perfil:** abre a versão curta, com um atalho para o mês no Perfil. Sem nenhum dia, a chama aparece apagada.
- **Depois da corrida,** a tela abre por cima do resumo, e Continuar volta para ele.
- Congelar a sequência não existe por enquanto.

### Feed
- **Seguindo:** posts de quem a pessoa segue, do mais novo ao mais antigo.
- **Para você:** posts públicos dos últimos 7 dias, ordenados por modalidades em comum, curtidas, comentários e novidade. Uma fórmula simples basta no começo. Os da própria pessoa entram junto, mesmo os só para seguidores.
- Pessoas bloqueadas somem dos dois lados.

### Atividades importadas
- Nada importado é publicado sozinho. A pessoa sempre toca em Postar.
- Os treinos do Hevy contam no histórico, nos recordes e na sequência, como os registrados no app.
- Dois registros da mesma modalidade com horários sobrepostos são a mesma atividade. Fica o que tem percurso e mais dados.

### Medalhas

| Medalha | Critério | Metal |
|---|---|---|
| Primeiro Km | Correr 1 km | Bronze |
| Língua Rápida | Correr 5 km de uma vez | Prata |
| 10K na Pele | Correr 10 km de uma vez | Ouro |
| Meia Camaleão | Correr 21 km de uma vez | Platina |
| Primeira Anilha | 1º treino de musculação | Bronze |
| Tonelada | 1.000 kg de volume num treino | Ouro |
| Primeiro WOD | 1º treino de crossfit | Bronze |
| Cem Burpees | 100 burpees num treino | Prata |
| Sala Vira Box | 1º treino em casa | Bronze |
| Prato Colorido | 7 refeições registradas | Prata |
| Sete Dias Verdes | 7 dias seguidos treinando | Prata |
| Camaleão Completo | Corrida, musculação, crossfit e casa na mesma semana | Platina |

- O servidor confere as medalhas a cada atividade nova. Cada medalha é ganha uma vez, com a data da atividade.
- Medalha ganha não é retirada se a atividade for apagada.
- A próxima medalha é a bloqueada com maior porcentagem concluída.
- Cem Burpees depende de registro manual, porque os apps de saúde não contam burpees.

## 5. Identidade visual

O app tem modo escuro e modo claro, e a cor sempre indica a modalidade. O verde também é a cor das ações gerais, como o botão de Novo post e a aba ativa.

**Qual modo aparece:** o do celular, e o app troca junto com ele. Em Configurações, **Aparência** mostra três miniaturas do app: Claro, Do celular (padrão) e Escuro. O camaleão fica em cima da escolhida, pula de uma para a outra e troca de cor. A escolha vale na hora, sem sair da tela nem perder o que está em andamento, e fica guardada no aparelho.

| Uso | Escuro | Claro |
|---|---|---|
| Casa e ações gerais | `#3ecb74` | `#12803d` |
| Corrida | `#3d8bff` | `#1a69dc` |
| Crossfit | `#ff5140` | `#d6301f` |
| Musculação | `#a071ff` | `#7440ee` |
| Esportes, quando estão juntos | `#c3cbd6` | `#4b5560` |
| Dieta e refeição | `#ff9d2e` | `#d24400` |
| Progresso | `#ffffff` | `#101214` |
| Post normal | `#ff7ac8` | `#bf2a84` |
| Fundo | `#0b0c0d` | `#ffffff` |
| Cartão | `#16181a` | `#f4f5f7` |
| Borda do cartão | `#2a2d30` | `#dce0e5` |
| Linha divisória | `#22252a` | `#e6e9ed` |
| Texto | `#ffffff` | `#101214` |
| Texto secundário | `#a4a9ae` | `#59616a` |
| Texto e ícone sobre cor | `#0b0c0d` | `#ffffff` |
| Tubo apagado, só desenho | `#2b2f35` | `#d5dae0` |
| Contorno de controle desligado | `#6b727b` | `#818993` |

No claro, as cores das modalidades são mais fechadas, para o texto colorido continuar legível no branco. A lista completa está em `src/theme/colors.ts`.

Cada um dos 17 esportes de Mais esportes tem a própria cor, diferente das outras e das quatro principais, nos dois modos. Elas ficam em `src/theme/modalities.ts`. Como são muitas, a cor nunca aparece sozinha: o nome ou o ícone vai sempre junto.

- **Fontes:** Space Grotesk em títulos e números, Inter no resto. Caveat Brush, à mão, só no onboarding, nos carimbos de conquista e na contagem de Iniciar treino. A Fitmeleon Traço foi feita para o login e não entra nas telas do v4.
- **Logo:** sempre o mesmo desenho e as mesmas cores. No escuro, em neon; no claro, o brilho lavaria as letras, e elas vêm cheias. O ícone do app é o rosto em neon no meio de um halter, com anilhas brancas acesas dos dois lados, nas distâncias da logo verde, e a pele preenchida, para continuar legível pequeno. O ícone, a imagem de abertura e a de `assets/brand/fitmeleon-halter.png` saem todos de `ferramentas/marca/icones.mjs`.
- **Logo no print:** toda captura de tela sai com a logo no alto, no meio, mesmo nas telas que não a mostram. Ela fica desenhada onde o aparelho tapa: atrás da ilha dinâmica ou do recorte do iPhone, com o nome inteiro, e atrás do furo da câmera no Android, com o rosto do camaleão, do tamanho do furo. A olho nu, ninguém vê. Onde a logo já está na tela (topo do Início, boas-vindas, pé das Configurações), a escondida não aparece. Aparelho sem ilha, recorte ou furo não tem onde esconder, e o print sai sem ela: o Android só avisa do print depois de tirar a foto.
- **Abertura do app:** 2,2 segundos, sempre no escuro, nos dois modos. O celular mostra o rosto com os tubos apagados, e a animação começa nesse mesmo desenho: a luz corre pelos tubos, a pele muda de cor, o olho abre, as anilhas batem dos dois lados, ele faz uma repetição e a pessoa entra no app pela pupila dele. O app carrega por trás; se demorar mais, ele espera olhando em volta. Um toque pula para o fim. Com "Reduzir movimento" ligado, não há animação.
- **Papel continua papel:** as folhas da ficha são brancas nos dois modos, com tinta escura.
- **Área de toque:** no mínimo 44 × 44.
- **Barra inferior:** cápsula flutuante com cinco abas, ícone e nome, 64 de altura e 16 de margem lateral. **No iPhone com iOS 26 ou superior, ela é a barra da própria Apple, em Liquid Glass:** uma bolha de vidro marca a aba, segue o dedo que desliza de uma aba para outra, entorta os ícones por baixo e abre a aba onde o dedo solta. Os ícones, os nomes e as cores são os do app. Atrás dela não há fundo: a página passa por trás do vidro. Com Reduzir Transparência ligado nos Ajustes do iPhone, a cápsula fica opaca, e em volta dela a página continua à vista. O que abre por cima da página (folha, pergunta, menu, foto e mapa em tela cheia) cobre a barra e vai até o pé da tela. Nas versões anteriores do iOS, a barra não tem Liquid Glass. No Android 12 ou superior, no iPhone mais antigo e no navegador, desfoque com fundo translúcido, escuro ou claro conforme o modo, e um fio de luz na borda; no Android 11 ou anterior, e nos de até 4 GB de memória, só o fundo translúcido. A aba ativa acende, ícone e nome.
- **Vidro:** forra o que flutua por cima do conteúdo: a barra, o menu "…" e a pergunta de excluir, o campo de comentar, a escolha de modalidade, os avisos, as folhas que sobem de baixo, os painéis dos filtros e a doca da escolha de exercícios. No iPhone com iOS 26 ou superior é o Liquid Glass do sistema, sem tinta do app: vale o que a pessoa escolheu nos Ajustes do aparelho (mais transparente ou mais opaco, Reduzir Transparência). No Android 12 ou superior, no iPhone mais antigo e no navegador, é um desfoque com a cor do modo e um fio na borda. No Android 11 ou anterior, nos de até 4 GB de memória e nos avisos do Android, o fundo é quase fechado, sem desfoque.
- **Cor do dia:** a aba ativa tem a cor do último treino de hoje. Sem treino, verde. A aba do treino é a exceção: aberta, tem sempre a cor do tipo.

### Neon

O app é um letreiro apagado, e quem acende é a pessoa. Todo elemento importante tem dois estados: **vidro apagado** e **gás aceso**, na cor da modalidade.

- O que acende o tubo é um dado real: um passo, uma série, um treino, uma refeição.
- Um neon grande por tela. O resto é cartão liso e texto na cor do modo.
- Neon é título curto, contorno, número do momento e conquista. Texto de leitura, lista, formulário e aviso são sempre chapados.
- Tela vazia é o mesmo desenho, apagado, com uma frase que diz como acender.
- Cor nunca vem sozinha: sempre com ícone ou nome.
- No iPhone, a luz do alto da tela fica fora da rolagem, que começa abaixo da ilha: do iOS 26 em diante, o sistema cobre com uma faixa opaca o que rola por baixo da hora e da bateria.
- As peças ficam em `src/components/neon`. Todas aparecem na **Vitrine** (Configurações, só no desenvolvimento), acesas, apagadas e sem movimento.

### Android liso

As telas e as animações são as mesmas do iPhone. Por baixo, o Android tem um caminho próprio, para não engasgar:

- **Animações:** opacidade, posição, tamanho, giro e cor mudam direto na tela, sem recalcular o layout a cada quadro (`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`, no `package.json`). Animação nova deve usar essas propriedades, e não largura, altura ou margem. Se uma peça precisa das duas coisas, o tamanho vai em um `useAnimatedStyle` separado: uma largura no meio, mesmo parada, leva a animação inteira para o caminho lento.
- **Entradas animadas:** `react-native-reanimated` na 4.7.2 ou mais nova. Na 4.7.1, se a tela demorasse mais para montar do que a entrada dura, a peça ficava invisível para sempre.
- **Botões:** usar sempre o de `src/components/pressable`. O do React Native perde toques logo depois de uma animação dessas.
- **Manequins:** um componente nativo, em `modules/fitmeleon-android`, lê as folhas fora da linha da tela, no tamanho em que elas aparecem, junta a cor e o corpo em uma imagem só e troca os quadros sozinho. Para quando a tela sai da frente.
- **Números, datas e ordem alfabética:** só com `src/lib/format`. No Android, `toLocaleString` e `localeCompare` montam um formatador do sistema a cada chamada: pôr os 383 exercícios em ordem assim travava a primeira ficha aberta por segundos. O lint recusa os dois.
- **Sombras:** a que é larga e muda de tamanho junto com a peça não entra no Android (`floating`, em `src/theme/shadow.ts`).
- **Desfoque:** só do Android 12 em diante e com mais de 4 GB de memória.

### Movimento

| Momento | Comportamento |
|---|---|
| Trocar de página no Início | Acompanha o dedo e assenta com mola, sem passar do lugar. No toque, 320 ms |
| Início recolhe e volta | Topo, cápsula e botão de Novo post se movem juntos em uma mola de meio segundo, que passa só um pouco do ponto. Virar no meio do caminho continua de onde está |
| Menu lateral | Vai com o dedo e assenta com mola. A cauda se desenha e os itens entram um depois do outro, conforme ele abre |
| Novo post nas outras abas | Some e volta no lugar em 180 ms, sem mola |
| Página dos tipos de treino | Os cartões entram um depois do outro, e os manequins repetem o movimento enquanto a página está à vista |
| Entrar em um tipo | O cartão tocado cresce até tomar a tela e a cor se desfaz, em 320 ms. Ele começa a crescer na hora do toque; se a tela do tipo demorar a montar, a cor cobre a espera |
| Mudar a ordem do treino | Os cartões viram uma lista com o exercício na mão, os outros abrem espaço e o celular vibra a cada lugar. Ao soltar, assenta em 170 ms |
| Fazer bi-set | Parado em cima de outro por 170 ms, o cartão de baixo cresce para receber os dois, o da mão encaixa e o aviso aparece, com vibração |
| Pastas | Sobem inclinadas, com 70 ms de diferença, e assentam em menos de 1 segundo. Ao abrir uma, as outras caem em 240 ms, e a ficha aparece por cima dela |
| Mostradores do dia | Os tracinhos acendem em volta e o número sobe |
| Novo post | Sobe de baixo. Trocar a cor leva 320 ms |
| Postar | Uma linha de luz desce a tela em 800 ms, uma vez, e o post novo entra |
| Curtir | A língua vai e volta em 220 ms, o camaleão pula com mola e a cor corre da cabeça ao rabo em 320 ms. Com menos movimento ligado, só muda de cor |
| Menu "…" | Cresce do ponto tocado com mola curta e assenta em 200 ms, só com o vidro. Fecha em 150 ms |
| Segurar post, pasta, exercício ou atividade | A coisa cresce 2% em 300 ms e se solta com a mesma mola do menu, que chega junto. Nada pisca nem muda de cor |
| Excluir | O post falha e apaga como um tubo, e a lista fecha o espaço em 260 ms |
| Aviso no alto | Cai de trás da ilha do iPhone, abre e some depois de 2,2 segundos (4,2 quando algo deu errado) |
| Campo de comentar | Abre em cartão com mola e fecha em 180 ms |
| Tocar na foto | Ela afunda 4% e cresce até a largura da tela com mola curta, enquanto o fundo escurece. Ao fechar, volta em 180 ms |
| Fio da resposta | Enche de cima para baixo em 800 ms, do post até quem responde |
| Mural apagado | Pisca, tenta ligar uma vez e apaga, em 2 s. Só ao chegar na tela |
| Tubo ligando | Acende, falha duas vezes e firma, em 0,4 s. Nunca em ciclo |
| Linha que se desenha | 800 ms |
| Toque em botão ou cartão | Afunda 4% em 90 ms, volta com mola e vibra de leve |
| Arrumar as fichas | A pasta vai com o dedo, as outras abrem espaço com mola e o celular vibra a cada lugar |
| Escolher exercício | A linha acende, e o escolhido entra na doca, que cresce para caber |
| Painel de vidro dos filtros | Cresce do botão tocado com mola curta e volta para ele ao fechar. O camaleão espia pela borda e olha para o que foi tocado |
| Virar o corpo | O manequim gira em 460 ms, ou acompanha o dedo e assenta de frente ou de costas |
| Folha que sobe de baixo | De vidro, solta das bordas da tela. Sobe em 320 ms e desce com o dedo. Solta depois de 110 pontos, ou com um puxão, ela sai; antes disso, volta |
| Ficha puxada para a esquerda | Vai com o dedo e para com o botão de excluir à mostra. Solta antes da metade, volta |
| Voltar para os tipos de treino | A tela sai pela direita com o dedo, e a página vem por baixo na metade do passo. Solta antes de um terço, volta |
| Barrinha das abas de texto | Desliza em 320 ms |
| Medalha aberta | Gira no eixo vertical em 700 ms |
| Gráfico | A linha se desenha em 1 s quando aparece na tela, e a semana atual ganha destaque. Ao trocar a modalidade, 550 ms |
| Sequência no Perfil | O número sobe de 0 em 900 ms e os dias surgem em cascata |
| Tela da Sequência | A festa dura 6,9 s, e um toque pula para o fim: faísca e língua em 1,1 s, pele rachando em 0,6 s, estouro em 0,2 s, fogo tomando forma em 1 s, número rolando em 0,7 s, cartão da semana, dias em cascata, a brasa, que cai em 0,5 s, e a ficha do dia, que salta e bate em 0,8 s. O botão Continuar aparece aos 5,8 s. A versão curta dura 4,2 s, com o botão aos 3,1 s. Com menos movimento ligado, tudo já aparece pronto |
| Troca de aba | Uma tela se dissolve na outra |

Os tempos ficam em `src/theme/motion.ts`. A animação nunca faz a pessoa esperar. O app tem três vibrações: toque, seleção e sucesso. A festa da Sequência é a única cena longa, e um toque a encerra.

Com "Reduzir movimento" ligado no celular, os tubos já aparecem acesos e as animações são trocadas por transições simples.

## 6. Dados (Cloud Firestore) — Proposta

A atividade é separada do post: ela existe no perfil mesmo sem ser publicada, e um post pode não ter atividade. O Firestore guarda documentos em coleções, sem junções; por isso o post leva uma cópia dos números que mostra.

| Coleção | Guarda | Quem lê | Quem escreve |
|---|---|---|---|
| `users/{uid}` | nome de usuário, nome, bio, foto, fuso, conta privada, contadores, visibilidade padrão dos posts, selo e plano | todos (perfil público) | a própria pessoa; o selo e o plano, os donos do app |
| `users/{uid}/activities/{id}` | modalidade, título, início, duração, origem, código externo, calorias, batimento médio, `run` (`kind`, o tipo: `run`, `walk`, `ride`, `hike` ou `trail`, e sem ele é corrida; distância, `elevationM`, a soma das subidas, `altitudeM`, a elevação média, `splits`, os segundos de cada quilômetro completo, e `active`, o gasto médio da gravação, sem o peso nem o repouso; `met` nas gravadas até 30/12/2026), `sets` (exercício, ordem, repetições, carga, recorde, `drop` na linha de drop-set e `joined` no exercício feito junto com o anterior), `cardio` (só na musculação e só se houve: aparelho, segundos, metros ou nada, e `at`, quantas linhas de `sets` vieram antes), `wod` (nome, formato, resultado, RX ou adaptado, recorde), `moves` (movimentos do WOD ou do treino em casa, com o total de repetições), `rounds` do treino em casa, `sport` nos outros esportes (`id`, `nums`, os números, `picks`, as escolhas, e `effort`, o esforço), id da ficha usada, id do post se publicada | o dono | o dono e o servidor |
| `users/{uid}/activities/{id}/route/full` | percurso completo: `lines`, um texto em formato polyline por trecho sem pausa | o dono | o dono |
| `users/{uid}/plans/{id}` | ficha de treino: nome, tipo de treino, lugar no rodízio do tipo (letra de A a G, que não aparece na tela), exercícios ou partes (nome, séries ou vezes, repetições, metros; na musculação, `joined` no que se faz junto com o de cima e `drops`, quantas vezes a carga baixa em cada série, e `minutes` no cardio), formato do WOD, rounds, `orderedAt` (quando a pessoa arrumou a pilha), datas | o dono | o dono |
| `users/{uid}/meals/{id}` | tipo, horário, kcal, proteína, carbo, gordura | o dono | o dono |
| `users/{uid}/stats/current` | sequência, dias seguidos, recorde, totais das 12 semanas | o dono e quem pode ver o perfil | só o servidor |
| `users/{uid}/medalsEarned/{medalId}` | data e atividade que gerou | todos | só o servidor |
| `users/{uid}/healthConnections/{fonte}` | reservado para a importação de treinos: fonte, dados ligados, última sincronização. A escolha da fonte dos passos fica só no aparelho | o dono | o dono |
| `usernames/{nome}` | de quem é o @ (`uid`) e desde quando. O id é o próprio @, e por isso não há dois iguais | qualquer um, um de cada vez, para o cadastro saber se está livre | o dono, junto com o perfil |
| `users/{uid}/private/onboarding` | nome completo, nascimento, sexo, origem, objetivo, modalidades, experiência, músculos, rotina, lugar, dia a dia, refeições com o horário, estilo, restrições, lembretes se entrou no Ranking (`rankingJoined`; `rankingHidden` é das versões antigas) e quando respondeu que nenhum cuidado de saúde vale para ela (`dietClearAt`) | o dono | o dono |
| `users/{uid}/private/settings` | último tipo de treino aberto e quando | o dono | o dono |
| `users/{uid}/weights/{aaaa-mm-dd}` | peso em kg, origem, data da gravação. Só pode ser gravado se `private/body` existir | o dono | o dono |
| `users/{uid}/private/body` | silhueta, altura, peso do começo, unidade, meta, ritmo, alergias. Só existe com o consentimento `dados_corpo`. Quem autoriza depois começa só com a unidade | o dono | o dono |
| `users/{uid}/private/diet` | as refeições, as opções, o que a pessoa pediu para mudar e o que respondeu na conversa com o Leon | o dono | o dono |
| `users/{uid}/private/foods` | os alimentos que a pessoa cadastrou | o dono | o dono |
| `users/{uid}/diary/{aaaa-mm-dd}` | a água e o que foi comido no dia, com os valores de quando foi anotado | o dono | o dono |
| `plates/{uid}` | a foto do prato à espera da IA. Apagada com a resposta | o dono e o servidor da IA | o dono, com plano em dia e a autorização da IA |
| `plateAnswers/{uid}` | o que a IA viu na foto. Apagada pelo app depois de lida | o dono e o servidor da IA | o servidor da IA |
| `plateUse/{uid}` | quantas fotos a pessoa já usou no mês, e o limite | o dono e o servidor da IA | o servidor da IA |
| `dietAsks/{uid}` | o pedido de dieta à espera da IA: metas, refeições, o que não come e as respostas. Apagado com a resposta | o dono e o servidor da IA | o dono, com plano em dia e a autorização da IA |
| `dietAnswers/{uid}` | as comidas que a IA escolheu. Apagada pelo app depois de lida | o dono e o servidor da IA | o servidor da IA |
| `dietUse/{uid}` | quantas dietas e mudanças a pessoa já usou no mês, e o limite | o dono e o servidor da IA | o servidor da IA |
| `users/{uid}/consents/{id}` | finalidade (termos, privacidade, maior_de_18, dados_corpo, saude com as categorias), versão do texto, data, retirada | o dono | o dono (sem apagar) |
| `users/{uid}/feed/{postId}` | linha do tempo de Seguindo, quando houver servidor | o dono | só o servidor |
| `follows/{seguidor_seguido}` | quem segue, quem é seguido, estado do pedido | os dois | o seguidor cria; o seguido aceita |
| `ranking/{uid}` | nome, sequência, recorde, modalidade mais feita, se a conta é privada, validade. Só existe para quem entrou | quem usa o app; conta privada, só quem ela aceitou | o dono |
| `posts/{id}` | autor (cópia do nome), tipo, texto, local, quem pode ver, cópia do treino anexado (sem batimento, peso, calorias nem esforço; na corrida, com o percurso sem as pontas, um texto em formato polyline por trecho), fotos e vídeos (o vídeo vai junto da foto que é a capa dele), curtidas, comentários, data | conforme a visibilidade | o autor; os números de curtidas e comentários mudam só junto com a curtida ou o comentário que contam |
| `posts/{id}/likes/{uid}` (a curtida) | data | quem vê o post | a própria pessoa |
| `posts/{id}/comments/{id}` | autor, nome, texto, data, comentário que responde, curtidas, respostas | quem vê o post | cria quem comenta; apaga quem comentou ou o autor do post; os números mudam só junto com a curtida ou a resposta que contam |
| `posts/{id}/comments/{id}/likes/{uid}` (a curtida) | data | quem vê o post | a própria pessoa |
| `exercises/{id}` | nome, grupo muscular, modalidade | todos | ninguém pelo app |
| `medals/{id}` | nome, critério, metal, cor, imagem (lista fixa de 12) | todos | ninguém pelo app |
| `blocks/{quem_bloqueado}` | quem bloqueou e quem | quem bloqueou | quem bloqueou |
| `reports/{id}` | quem, contra quem ou qual post, motivo, situação | os donos, no painel | quem denuncia cria; os donos fecham |
| `owners/{uid}` | quem é dono do app | cada um só o próprio | ninguém: só pelo console do Firebase |
| `usage/{uid}` | primeira e última vez no app, sistema e versão, uma marca por dia | a pessoa e os donos | a pessoa |
| `subscriptions/{uid}` | plano, tempo, começo, fim (vazio no vitalício) e quem deu | a pessoa e os donos | os donos |
| `suspensions/{uid}` | até quando, se pode criar outra conta, motivo e quem suspendeu | a pessoa e os donos | os donos |
| `suspendedMarks/{marca}` | e-mail e aparelho de quem não pode criar outra conta, embaralhados | o próprio aparelho ou e-mail, e os donos | o app de quem foi suspenso; os donos apagam |
| `panelLog/{id}` | o que cada dono mudou no painel | os donos | os donos, sem mudar nem apagar |
| `panel/downloads` | downloads copiados das lojas | os donos | os donos |
| `panel/ai` | escolhas da IA: modelo, esforço, fotos por plano e teto de gasto | os donos e a VPS | os donos |
| `panel/aiState` | se a chave vale, e o gasto e os pedidos do mês | os donos e a VPS | a VPS |
| `panel/aiTest`, `panel/aiAnswer` | a última pergunta de teste e a resposta, sem dado de ninguém | os donos e a VPS | os donos perguntam, a VPS responde |
| `panel/bridge` | qual conta é a da VPS | os donos | os donos |
| `panel/cli` | modelo e esforço da Claude CLI | os donos e a VPS | os donos |
| `panel/bridgeState` | último sinal da VPS: se a CLI está ligada, a versão e o que ela está usando | os donos | a VPS |

- Peso em kg, distância em metros e tempo em segundos. A formatação fica no app.
- Horários em UTC, com o fuso do perfil para calcular semana e sequência.
- No que o app grava em Iniciar treino, a origem é `gps` e o id nasce no aparelho: tentar salvar de novo grava por cima, sem duplicar. A atividade e o percurso são gravados e apagados juntos.
- O id da atividade importada é `origem_códigoExterno`, para a mesma atividade não entrar duas vezes.
- Sequência, totais semanais e medalhas são calculados no servidor (Cloud Functions) a partir das atividades.
- "Seguindo" usa uma linha do tempo por pessoa (`users/{uid}/feed`), preenchida pelo servidor quando alguém publica. Até haver servidor, ela sai dos posts públicos dos últimos 7 dias que o Para você já trouxe, só os de quem a pessoa segue, e a conta de seguidores é feita ao abrir o perfil. "Para você" consulta os posts públicos dos últimos 7 dias.
- Peso, sono e batimentos nunca saem da área privada da pessoa e não são copiados para posts.

## 7. Integrações

O Apple Saúde entra na versão 1. O Health Connect e o Garmin direto ficam para depois, porque dependem de aprovação.

| Fonte | O que traz | Limite que afeta o app |
|---|---|---|
| Apple Saúde | Treinos, percurso, batimentos, passos, energia, peso, sono | O percurso pode chegar depois do treino, então o app precisa atualizar o mapa mais tarde |
| Health Connect, depois | Os mesmos grupos, incluindo o que o Samsung Health envia. No Android 14 ou mais novo, conta também os passos do aparelho | Só 30 dias de histórico, a menos que a pessoa dê uma permissão extra |
| Hevy | Treinos de musculação, com séries, cargas, bi-set, drop-set e cardio | Só pelo arquivo que a própria pessoa exporta. Peso em libras vira quilo |
| Strava, depois | Corridas e pedaladas | Só pode mostrar os dados para a própria pessoa: não vão para o feed nem para o Ranking. Pede assinatura e servidor |
| Garmin, versão 1 | Treino e batimentos, pela saúde do celular | O Garmin não envia o percurso ao Apple Saúde. A corrida entra sem mapa |
| Garmin, depois | Atividade completa, e o treino do dia enviado ao relógio | Exige cadastro como empresa |

- **Se o Health Connect voltar:** o código saiu inteiro no PR "Android: tirar o Health Connect da primeira versão", e desfazer esse PR o traz de volta. É preciso declarar cada permissão no Play Console e esperar a análise do Google. Usava a biblioteca `react-native-health-connect` 5.2 (a 6.0 exige React Native 0.89, e o Expo SDK 58 usa o 0.88). O percurso gravado por outro app pede autorização da pessoa, uma corrida por vez, e não pode ser lido em segundo plano. A Samsung só libera a leitura direta do Samsung Health para parceiros aprovados: os passos dele chegam pelo Health Connect.
- **Garmin:** o programa de desenvolvedores reabriu em outubro de 2026. O nível Starter inclui as APIs de atividades e de treinos, sem histórico e com número limitado de usuários. O pedido exige site público e política de privacidade.
- **Mapas reais:** estilo escuro ou claro do Mapbox, conforme o modo, com o percurso no azul de Corrida. No feed, imagem estática, que recebe só o percurso já sem as pontas. Na corrida, no resumo e no detalhe, mapa nativo (`@rnmapbox/maps` 10.3), com o envio de localização do Mapbox desligado: o percurso inteiro é desenhado no aparelho. Mover o mapa no detalhe fica para depois. No navegador, que serve só para desenvolver, aparece o desenho sem ruas. O logo e os créditos do Mapbox ficam visíveis, por exigência dele.
- **GPS do celular:** `expo-location` com `expo-task-manager`. No Android, um serviço com aviso fixo mantém a gravação com a tela apagada; no iPhone, o modo de localização em segundo plano, com o sinal azul do sistema. Nenhum dos dois pede a localização "o tempo todo". Fechar o app na lista de recentes para o GPS no iPhone.
- **Biblioteca:** `@kingstinct/react-native-healthkit` 16, no iPhone, que já traz leitura de percurso. Falta provar em um aparelho real: é a primeira tarefa técnica, com o roteiro em `docs/prova-saude.md`.

## 8. Tecnologia

Um código só para iPhone e Android, com Expo e React Native, e o Firebase no servidor.

```
Celular: Apple Saúde ou contador de passos → App Fitmeleon (Expo) ← Mapbox
                                     ↕ cada pessoa só lê o que pode ver (Security Rules)
Firebase, região São Paulo: Authentication · Firestore · Storage (fotos e vídeos) · Cloud Functions (medalhas, sequência, linha do tempo, corte do percurso público, avisos)
                                     → Expo Push (avisos no celular)
Garmin Connect: depois da versão 1
```

| Parte | Escolha | Motivo |
|---|---|---|
| App | Expo SDK 58, TypeScript, Expo Router | Versão estável hoje (58.1). O SDK 59 está em beta |
| Animações | Reanimated e Gesture Handler | O Início que se recolhe e o gráfico que se desenha |
| Neon | `@shopify/react-native-skia` nos tubos; sombra nativa em cartões e pastas | O brilho é desfocado pela placa de vídeo. A sombra nativa é mais leve onde a forma é um retângulo |
| Imagem do treino | Desenho no Skia; `expo-media-library` para salvar na galeria, `expo-sharing` para abrir a lista de apps e `expo-file-system` para o arquivo temporário | A prévia e a imagem saem do mesmo desenho. Tudo é feito no aparelho |
| Vídeo | `expo-video` para tocar e tirar os quadros; `modules/video-export`, do projeto, para cortar e diminuir (AVFoundation no iPhone, Media3 no Android) | Tudo é feito no aparelho, sem servidor e sem serviço pago |
| Editor de foto | Skia: a prévia e a imagem final saem do mesmo desenho | A mesma peça do Compartilhar treino |
| Vibração | `expo-haptics` | Toque com resposta, nos dois sistemas |
| Sons | `expo-audio` | Só para tocar os sons do app, sem pedir o microfone. Os arquivos saem de `ferramentas/sons/gerar.py` |
| Liquid Glass | `expo-glass-effect` e `expo-blur` | Nativo no iOS 26 ou superior. Nos outros, desfoque com a cor do modo. Uma peça só, `src/components/glass.tsx` |
| Barra inferior | No iOS 26 ou superior, a nativa (`expo-router/native-tabs`), em `src/components/liquid-tabs.tsx`. Nos outros, a do app, em `src/components/pill-tab-bar.tsx`. A cápsula que encolhe até a casa é a mesma nos dois, em `src/components/tab-capsule.tsx` | A bolha de vidro que segue o dedo só existe na barra da Apple. O que falta no React Native está em `modules/fitmeleon-ios`: tirar a faixa lisa atrás dela. Precisa do Xcode 26 ou mais novo para compilar |
| Servidor | Firebase (SDK JavaScript no app) | Decisão do cliente. Reúne contas, banco, arquivos e funções, com região em São Paulo |
| Mapa | Mapbox | Imagem estática no feed; mapa nativo na corrida, no resumo e no detalhe |
| Avisos | `expo-notifications`, marcados no próprio celular, ActivityKit e App Intents para a Ilha Dinâmica e os botões dela (`modules/fitmeleon-ios`, com a extensão montada pelo `plugin.js`), e `expo-background-task` para conferir seguidores. Expo Push quando houver servidor | Funcionam hoje, sem servidor e sem a conta paga da Apple |
| Site | Páginas prontas (HTML, CSS e JavaScript) em `site/`, na VPS da Hostinger, no contêiner Docker `fitmeleon-site`, com Caddy | Sem banco e sem bibliotecas. Usa os textos legais do código do app. O boneco e o corpo em linhas ficam em `site/desenhos` |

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
| Justificar cada dado do Health Connect | Google | Não se aplica à primeira versão, que não pede nenhum. Se ele voltar, pedir só o que uma tela usa |
| Outro login que proteja o e-mail, se houver Google | Apple 4.8 | Entrar com a Apple está pronto no código. No iPhone publicado, os dois botões aparecem juntos ou nenhum aparece. Antes de ligar o da Apple, Excluir conta precisa também avisar a Apple (revogar o acesso) |
| Declarar o serviço de localização em primeiro plano, com vídeo de uso | Google Play | Só o botão Iniciar treino usa, em atividade começada e terminada pela pessoa |
| 12 pessoas testando por 14 dias seguidos | Google Play | Vale para conta pessoal nova. Juntar os testadores antes do lançamento |

**Aceite dos termos:** depois de criar a conta, por e-mail, Google ou Apple, a pessoa aceita os Termos de Uso, confirma que leu a Política de Privacidade e declara ter 16 anos ou mais e, com 16 ou 17, que o responsável sabe e concorda. Sem isso, o app não abre. O registro fica em `users/{uid}/consents`, com a versão do texto e a data, e uma versão nova pede novo aceite. Os textos ficam em `src/legal/documents.ts` e abrem também pelo Perfil. O consentimento de saúde é pedido à parte, ao conectar.

**Links de perfil e de post:** `fitmeleon.com/@nome` e `fitmeleon.com/p/id` mostram a página na hora, com o botão que abre o app direto naquela tela (`fitmeleon://u/nome` e `fitmeleon://post/id`).
- **Perfil:** foto, nome, @, bio, atividades, seguidores e seguindo. Os dados vêm de `cards/{@}`, um cartão que o app de cada pessoa mantém igual ao perfil. A conta privada mostra o mesmo, com o aviso "Perfil privado", e nenhum post. Quem ainda não abriu a versão do app que publica o cartão aparece só com o @: os dados só vão para a internet depois do aceite da Política que explica isso.
- **Post:** nome, texto, foto e números do treino, só nos posts para "Todos". Os outros respondem "Este post está em camuflagem".
- **Quem guarda o acesso são as regras do banco:** o servidor do site lê como um visitante sem conta. Conta que fica privada, troca de @ ou é suspensa some da página em até um minuto.
- **Fora dos buscadores:** as páginas pedem para não ser indexadas, e as fotos passam pelo servidor do site.
- **Abrir sem passar pela página** precisa da conta paga da Apple e da assinatura do Android: o site já tem onde pôr os dois (`site/config.mjs`).

**Site:** `fitmeleon.com` apresenta o app e publica os Termos de Uso (`/termos/`), a Política de Privacidade (`/privacidade/`) e um resumo da LGPD com o caminho para pedir a exclusão da conta (`/lgpd/`). O botão **Baixar o app** abre `/app/`, uma página só com as lojas e um código QR. São os endereços a informar nas lojas. O site não usa cookies nem rastreamento; o servidor guarda os registros de acesso por cerca de seis meses. Como publicar: `site/LEIA-ME.md`.

**Dados do corpo:** o aviso de consentimento aparece no onboarding, junto da primeira pergunta do corpo e antes da resposta. A pessoa pode não informar sem perder o acesso ao app. Fica registrado em `consents` quando a conta é criada.

**Retirar a autorização do corpo:** não há botão só para isso. Os dados do corpo saem ao excluir a conta, ou por pedido ao e-mail de contato, como diz a Política de Privacidade.

**Remoção de dados:** os Termos de Uso, a Política de Privacidade e a página `/lgpd/` dizem para escrever para `fitmeleon.app@gmail.com`, pelo e-mail da conta. No app, tocar no endereço abre o e-mail do celular.

**Senhas e criptografia:** a senha nunca passa pelo nosso banco. Ela fica no Firebase Authentication, que guarda só o resultado embaralhado dela (scrypt), sem volta; nem os donos conseguem ver. O Firestore e o Storage guardam tudo criptografado no disco, e a conexão com o app é sempre criptografada. Isso protege contra quem roubasse os discos ou escutasse a rede. Contra outra conta, quem protege são as regras de acesso. Quem tem acesso ao console do Firebase ainda lê os dados que não são senha.

Regras de segurança (**Proposta**):
- O mapa público esconde os primeiros e os últimos 200 m do percurso, para não revelar onde a pessoa mora. O corte é feito no app, antes de gravar o post. Quando houver Cloud Functions, passa para o servidor.
- As regras de acesso ficam nas Security Rules do Firestore e do Storage, e não só no app.
- A localização só é usada nas telas de Iniciar treino e enquanto a atividade grava. O percurso inteiro fica na área privada da pessoa.
- Fotos perdem os dados de localização antes de subir.
- A imagem de Compartilhar treino é feita no aparelho, e a foto escolhida ali não sobe. O percurso sai sem ruas e sem os primeiros e os últimos 200 m. Peso do corpo e batimentos nunca entram.
- A idade mínima é 16 anos. O ECA Digital (Lei 15.211/2025) pede o padrão mais protegido para menores de 18: por isso a conta começa privada, para todo mundo, e ninguém entra no Ranking sem tocar em Entrar. A confirmar com advogado: se contas de 16 e 17 anos precisam ser ligadas à de um responsável.
- Peso, sono e batimentos são sempre privados.

A alimentação é registro e sugestão geral, calculada por fórmulas públicas: não é prescrição. As refeições prontas do Plus e do PRO precisam da revisão de um nutricionista antes do lançamento. Conteúdo de treino e dieta deve ser validado por profissionais com CREF e CRN. Um advogado deve revisar os termos antes do lançamento.

## 10. Ordem de construção

Cada etapa termina com algo que funciona no celular. A ordem coloca o maior risco técnico, o percurso vindo da saúde, logo no início.

1. **Base e prova da saúde.** Projeto, cores, fontes, barra inferior, banco e acesso de teste. Um protótipo lê uma corrida com percurso.
   - Pronto quando: uma corrida real aparece com mapa num iPhone e num Android.
2. **Perfil e atividades.** Perfil, lista de atividades, importação e registro manual de séries, WOD, casa e refeição.
   - Pronto quando: um treino registrado aparece na lista sem duplicar.
3. **Feed e Novo post.** Post normal e com assunto, fotos, curtir, comentar, seguir e as abas Para você e Seguindo.
   - Pronto quando: duas contas conseguem postar, seguir uma à outra e comentar.
4. **Resumo e medalhas.** Esta semana, gráfico de 12 semanas, sequência com chama e as 12 medalhas 3D.
   - Pronto quando: correr 5 km libera Língua Rápida e o gráfico bate com as atividades.
5. **Explorar e segurança.** Busca, sugestões, denúncia, bloqueio, exclusão de conta, consentimentos e avisos.
   - Pronto quando: todas as linhas da tabela de Privacidade e lojas estão atendidas.
6. **Login e teste fechado.** Ligar o Entrar com a Apple, com a conta paga, e distribuir para os primeiros testadores.
   - Pronto quando: 12 pessoas usaram o app por 14 dias e os erros graves foram corrigidos.

Depois da versão 1: Garmin direto, desafios, plano semanal, Premium e, se fizer sentido, o personal.

## 11. Arquivos do projeto

| Material | Onde está |
|---|---|
| Telas editáveis | Canvas do app: Início, Perfil e Conexões de saúde |
| Vídeo de referência | Fitmeleon app v4.mp4 |
| Chama e medalhas 3D | Fitmeleon app v5.mp4 |
| Tela do Novo post | Prévia em vídeo aprovada em 23/12/2026; o menu do Fitmeleon app v2.mp4 não vale mais |
| 12 medalhas em PNG, 800 × 1100 | Fitmeleon medalhas v2.zip |
| Logos e ícones por modalidade, em SVG e PNG | Fitmeleon logos v4.zip |
| Logos novas, em neon | Nome em `assets/brand/`; rosto e halter em SVG na mesma pasta, redesenhados das imagens enviadas em 24/12/2026 |
| Site | `site/`, com guia em `site/LEIA-ME.md` |

Preços, limites e regras das lojas foram consultados em dezembro de 2026.
