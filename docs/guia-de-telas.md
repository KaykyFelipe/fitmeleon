# Fitmeleon — guia de telas para desenho

Este documento descreve tudo o que o aplicativo terá na versão 1, para quem vai desenhar as telas. Ele funciona sozinho: não é preciso ler outros arquivos.

A fonte da verdade continua sendo `docs/especificacao.md`. O que está marcado com **(P)** é proposta: ainda não foi decidido e o desenho pode sugerir algo melhor.

## 1. O aplicativo em resumo

O Fitmeleon é um app brasileiro de treino e dieta com feed social. A pessoa registra ou importa treinos, registra refeições, publica o que quiser, segue outras pessoas e ganha medalhas.

- **Ideia central:** como um camaleão, o app muda de cor conforme a atividade do dia. Cada modalidade tem uma cor fixa.
- **Público:** adultos (18 anos ou mais) que já treinam e combinam modalidades: corrida, academia, crossfit e treino em casa.
- **Tom:** animado, próximo e direto, em português do Brasil. Incentiva sem cobrar e nunca faz a pessoa se sentir culpada.
- **Plataformas:** iPhone e Android.
- **Preço:** grátis. Não há anúncios, planos pagos nem telas de assinatura.

## 2. Regras para todos os desenhos

- Tela de celular em pé, **390 × 844**, com a barra de status no topo e a área segura embaixo.
- Só **tema escuro**.
- Todos os textos em **português do Brasil**, escritos por inteiro. Não usar texto de enchimento (lorem ipsum).
- Área de toque de no mínimo **44 × 44**.
- Margem lateral de 16 nas telas comuns e de 24 nas telas de conta. **(P)**
- Cartões com cantos de 16, campos com cantos de 12 e botões principais em forma de pílula, com 48 de altura.
- Texto principal com bom contraste. Informação nunca depende só da cor: sempre há um nome ou ícone junto.
- Números no formato brasileiro: `8,2 km`, `6.240 kg`, `44:17`, `5'24"/km`.
- A mesma peça (post, cartão, botão, barra) deve ser idêntica em todas as telas.

### Cores

| Uso | Cor |
|---|---|
| Fundo | `#0b0c0d` |
| Cartão | `#16181a` |
| Borda do cartão | `#2a2d30` |
| Linha divisória | `#22252a` |
| Texto principal | `#ffffff` |
| Texto secundário | `#a4a9ae` |
| Ações gerais: botão principal, botão +, aba ativa | `#3ecb74` |
| Texto sobre botão colorido | `#0b0c0d` |
| Folhas do logo | `#1fa85a` |

| Modalidade ou tipo | Cor | Ícone sugerido **(P)** |
|---|---|---|
| Refeição | `#ff9d2e` laranja | Prato ou maçã |
| Treino (academia) | `#a071ff` roxo | Halter |
| Corrida | `#3d8bff` azul | Tênis ou corredor |
| Crossfit | `#ff5140` vermelho | Kettlebell |
| Casa | `#3ecb74` verde | Casa |
| Progresso | `#ffffff` branco | Seta subindo |

O vermelho do crossfit também aparece em mensagens de erro, sempre com texto. **(P)**

### Letras

- **Space Grotesk:** títulos e números grandes.
- **Inter:** todo o resto.
- **Fitmeleon Traço:** fonte própria, feita só para a tela de entrada. Usar apenas se o arquivo da fonte for fornecido.

### Marca

- **Logotipo:** a palavra FITMELEON em letras brancas largas e geométricas. No lugar do miolo da letra M há duas folhas verdes que formam o rosto de um camaleão: um olho, um sorriso e o rabo em espiral.
- **Ícone do app:** as mesmas folhas entre os pesos brancos de um halter, sobre fundo escuro.
- Usar os arquivos fornecidos, sem redesenhar: `assets/brand/fitmeleon-logotipo-branco.png` e `assets/images/icon.png`.

### Peças que se repetem

- **Barra inferior:** pílula flutuante, 64 de altura e 16 de margem lateral, com fundo translúcido desfocado. Cinco ícones, nesta ordem: Início, Treinos, Dieta, Evolução e Perfil. O ativo fica verde.
- **Botão +:** círculo verde no canto inferior direito, acima da barra. Aparece no Início.
- **Abas do topo:** texto com uma barrinha verde embaixo da aba ativa.
- **Foto de pessoa:** redonda, com um aro na cor da modalidade. No perfil, o aro tem quatro cores: azul, roxo, vermelho e verde.
- **Selo de recorde:** pequeno, na cor da modalidade, com a palavra "Recorde".

## 3. Mapa do aplicativo

```
Abertura
└─ Entrar / Criar conta ─ Esqueci a senha
   └─ Aceite dos termos ─ Termos de Uso · Política de Privacidade
      └─ Completar perfil (P)
         └─ App, com cinco abas
            ├─ Início:   Para você · Seguindo · Explorar
            │            ├─ Menu do + → Novo post
            │            ├─ Comentários · Menu "…" do post
            │            ├─ Perfil de outra pessoa
            │            └─ Notificações
            ├─ Treinos:  registrar academia, crossfit, casa ou corrida → Detalhe da atividade
            ├─ Dieta:    registrar refeição
            ├─ Evolução: progresso por modalidade
            └─ Perfil:   Resumo · Atividades · Medalhas
                         ├─ Medalha aberta · Seguidores e seguindo
                         ├─ Editar perfil
                         └─ Configurações → Conexões de saúde, privacidade, bloqueados, excluir conta
```

## 4. Telas

### A. Entrada e conta

**A1. Abertura**
Fundo escuro com o ícone do app no centro. Dura só o tempo de carregar.

**A2. Entrar (P)**
- Logotipo, frase curta ("Treino, dieta e evolução") e um detalhe com as cores das modalidades.
- Alternância entre **Entrar** e **Criar conta**.
- Campos **E-mail** e **Senha**, com rótulo sempre visível e botão para mostrar a senha.
- Link **Esqueci a senha**.
- Botão principal **Entrar**.
- Divisor "ou", com **Continuar com Google** e **Continuar com a Apple**.
- Rodapé com Termos de Uso e Política de Privacidade.

**A3. Criar conta (P)**
Mesma tela, com a outra opção marcada. Embaixo da senha, a dica "Pelo menos 6 caracteres". Botão **Criar conta**.

**A4. Entrar, com erro (P)**
O campo errado ganha borda vermelha e o texto logo abaixo: "E-mail ou senha incorretos."

**A5. Esqueci a senha (P)**
Campo de e-mail e botão **Enviar link**. Depois do envio: "Se houver uma conta com esse e-mail, você vai receber um link para criar uma nova senha."

**A6. Aceite dos termos**
- Título "Antes de começar" e links para Termos de Uso e Política de Privacidade.
- Caixa 1: "Aceito os Termos de Uso e li a Política de Privacidade."
- Caixa 2: "Tenho 18 anos ou mais."
- Aviso: "Este aceite não libera seus dados de saúde. O app pede essa permissão à parte, se você quiser conectar."
- Botão **Aceitar e continuar**, apagado até marcar as duas caixas, e **Não aceito, sair**.

**A7. Texto legal**
Página de leitura com seta de voltar, título e seções numeradas. Serve para os Termos e para a Política.

**A8. Completar perfil (P)**
Foto (opcional), nome, nome de usuário com aviso de disponível ou em uso, e as modalidades que pratica, em botões coloridos. Botão **Começar**.

### B. Início e feed

**B1. Início, Para você**
- Topo fixo com logotipo e sino de notificações com ponto verde quando há novidade. Abaixo, as abas Para você, Seguindo e Explorar.
- Lista de posts, botão + e barra inferior.
- Não desenhar ícone de mensagens: não há conversa privada nesta versão.

**B2. Os seis tipos de post**
Todo post tem: foto do autor com aro colorido, nome, tempo ("há 2 h"), tipo e detalhe, menu "…", texto, coração com número, comentário com número e compartilhar. O coração curtido fica na cor da modalidade.

| Tipo | O que mostra | Ação própria |
|---|---|---|
| Refeição | Foto 4:5 e qual refeição do dia | **Ver macros**: abre kcal, proteína, carboidrato e gordura |
| Corrida | Título, distância, ritmo, tempo, mapa escuro com percurso azul, local e recorde | **Ver splits** |
| Treino | Até 2 fotos lado a lado, duração, séries, volume, exercícios e recorde | **Copiar treino** |
| Crossfit | Nome do WOD, movimentos, resultado e selo RX ou Adaptado | Nenhuma |
| Casa | Duração, exercícios e dias seguidos | Nenhuma |
| Progresso | Fotos de antes e depois e o período | Nenhuma |

Um post também pode ter só texto e foto, sem números.

**B3. Seguindo**
Igual ao B1, com posts de quem a pessoa segue, do mais novo ao mais antigo. Vazio: "Siga pessoas para ver os posts delas aqui", com o botão **Explorar**.

**B4. Explorar (P)**
Busca de pessoas no topo, sugestões de quem seguir em cartões na horizontal (foto, nome, modalidades e botão **Seguir**) e posts em alta em grade. Desenhar também os resultados da busca.

**B5. Menu do +**
Fundo desfocado com a pergunta "Que cor tem seu dia hoje?". Seis opções coloridas sobem em cascata: Refeição, Treino, Corrida, Crossfit, Casa e Progresso. O + vira um x.

**B6. Novo post**
- Topo com fechar, o tipo escolhido na sua cor e o botão **Postar** na mesma cor.
- Campo de texto com o convite do tipo (tabela abaixo).
- Cartão da última atividade do mesmo tipo, anexado sozinho, com um x para tirar.
- Ações: foto ou vídeo, câmera e local. Seletor de quem vê: **Todos** ou **Só seguidores**.

| Tipo | Convite |
|---|---|
| Refeição | O que tem no prato hoje? |
| Treino | Como foi o treino? |
| Corrida | Como foi a corrida? |
| Crossfit | Qual foi o WOD de hoje? |
| Casa | O que rolou no treino em casa? |
| Progresso | Conta sua evolução |

**B7. Quem pode ver**
Painel que sobe no primeiro post: "Quem pode ver seus posts?", com Todos e Só seguidores. Aviso: "Você pode trocar a cada post."

**B8. Comentários (P)**
Painel com a lista (foto, nome, tempo e texto) e campo para escrever embaixo. O próprio comentário pode ser apagado.

**B9. Menu "…" do post (P)**
No post de outra pessoa: Denunciar e Bloquear. No próprio post: Editar, Mudar quem pode ver e Apagar.

**B10. Denunciar (P)**
Lista de motivos: spam, assédio ou ódio, nudez, violência, incentivo a comportamento perigoso e outro. Depois, a confirmação "Recebemos sua denúncia" e a opção de bloquear a pessoa.

**B11. Notificações (P)**
Lista por dia: curtidas, comentários, novos seguidores, pedidos para seguir (com **Aceitar** e **Recusar**) e medalhas ganhas.

### C. Treinos (P)

Aba ainda sem desenho anterior: há liberdade para propor.

**C1. Treinos**
Cartões para registrar academia, crossfit, casa ou corrida, cada um na sua cor. Abaixo, as atividades recentes. Não há plano semanal nesta versão.

**C2. Registrar academia**
Nome do treino, tempo correndo e lista de exercícios. Cada exercício tem linhas de série com repetições e carga em kg. Botões **Adicionar série**, **Adicionar exercício** e **Concluir**. Precisa ser fácil de usar com uma mão, no meio do treino.

**C3. Escolher exercício**
Busca e filtro por grupo muscular: peito, costas, pernas, ombros, braços e abdômen.

**C4. Registrar crossfit**
Nome do WOD, formato (Por tempo, AMRAP, EMOM), movimentos com repetições, resultado e a escolha RX ou Adaptado.

**C5. Registrar treino em casa**
Duração, exercícios e calorias (opcional).

**C6. Corrida**
A corrida vem do celular ou do relógio. A tela mostra corridas encontradas para importar. Se a saúde não estiver conectada, convida a conectar. Não há gravação de corrida ao vivo.

**C7. Treino concluído**
Comemoração na cor da modalidade, com os números, recordes e medalha nova, se houver. Botões **Postar** e **Agora não**. Nada é publicado sozinho.

**C8. Detalhe da atividade**
Título, data, origem (manual ou importada) e números. Na corrida: mapa interativo, ritmo por km (splits) e elevação. Na academia: exercícios e séries. No crossfit: WOD e resultado. O batimento médio aparece só para o dono, com um cadeado e "Só você vê".
Variação no Android: a corrida sem mapa mostra o botão **Mostrar percurso**.

### D. Dieta (P)

Aba ainda sem desenho anterior: há liberdade para propor.

**D1. Dieta**
Refeições do dia em lista, com horário e foto, e a soma de kcal, proteína, carboidrato e gordura. Troca de dia no topo. Não mostrar meta, dieta pronta, julgamento ("bom" ou "ruim") nem contagem regressiva de calorias.

**D2. Registrar refeição**
Qual refeição (café da manhã, almoço, lanche, jantar), horário, foto opcional e quatro campos digitados, todos opcionais: kcal, proteína, carboidrato e gordura. Botões **Salvar** e **Salvar e postar**.

### E. Evolução (P)

**E1. Evolução**
Seletor de modalidade, gráfico de 12 semanas na cor dela, três números da semana, recordes pessoais e comparação com a semana anterior. É uma versão simples: o painel completo fica para depois.

| Modalidade | Três números | Gráfico |
|---|---|---|
| Corrida | Distância, tempo, elevação | km |
| Academia | Volume, tempo, séries | toneladas |
| Crossfit | WODs, tempo, recordes | WODs |
| Casa | Treinos, tempo, calorias | minutos |

### F. Perfil

**F1. Perfil, Resumo**
- Cabeçalho: foto com aro de quatro cores, nome, bio, números de atividades, seguidores e seguindo, estado da sincronização ("Sincronizado há 5 min"), botões **Editar perfil** e **Compartilhar perfil** e engrenagem.
- Abas Resumo, Atividades e Medalhas.
- Cartão **Esta semana**: seletor de modalidade, três números e gráfico de 12 semanas, com a semana atual em destaque. Link "Ver todo o seu progresso".
- Cartão **Sequência**: chama 3D com o número de semanas seguidas, texto menor com dias seguidos e recorde, e a grade do mês. Cada dia tem a cor do treino, e hoje tem borda branca.

**F2. Perfil, Atividades**
Lista com miniatura (mapa, foto ou ícone colorido), título, tipo, data e números principais.

**F3. Perfil, Medalhas**
Progresso geral ("7 de 12"), próxima medalha com barra de progresso e grade de três colunas. As não conquistadas ficam cinza.

As medalhas são **3D, de metal**, com fita na cor da modalidade **(P)**:

| Medalha | Como ganhar | Metal |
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

As 12 imagens já existem. Se forem fornecidas, usar as originais.

**F4. Medalha aberta**
- Ganha: medalha grande girando, nome, critério, data e **Compartilhar no feed**.
- Bloqueada: medalha cinza, quanto falta, barra de progresso e **Bora buscar**.

**F5. Perfil de outra pessoa (P)**
Igual ao F1, sem engrenagem e sem sincronização, com **Seguir** e **Compartilhar**. O menu "…" tem Denunciar e Bloquear. Variações do botão: Seguir, Pedido enviado e Seguindo. Em conta privada, o conteúdo dá lugar a "Esta conta é privada. Siga para ver as atividades."

**F6. Seguidores e seguindo (P)**
Duas abas, busca e lista com foto, nome e botão.

**F7. Editar perfil (P)**
Foto, nome, nome de usuário e bio, com **Salvar**.

### G. Configurações e saúde

**G1. Configurações (P)**
Conta (e-mail e senha), Conexões de saúde, Privacidade (conta privada e quem vê os posts), Notificações, Pessoas bloqueadas, Termos de Uso, Política de Privacidade, Ajuda e contato, Sair e Excluir conta.

**G2. Pedido de consentimento de saúde (P)**
Aparece antes de conectar, separado dos termos. Explica quais dados serão lidos e para quê. Texto em destaque: "Nada é publicado sem você tocar em Postar. Peso, sono e batimentos são sempre privados." Botões **Conectar** e **Agora não**.

**G3. Conexões de saúde**
- Fonte conectada: Apple Saúde no iPhone ou Health Connect no Android. Mostrar só a do próprio celular.
- Seis chaves: Treinos, Distância e rotas, Frequência cardíaca, Passos e energia ativa, Peso e medidas, e Sono. As duas últimas começam desligadas.
- Última sincronização e **Desconectar**.
- Variação sem dados: "Nenhum dado recebido", com atalho para o app de saúde do celular.

**G4. Pessoas bloqueadas (P)**
Lista com **Desbloquear**.

**G5. Excluir conta (P)**
Explica o que será apagado, avisa que não dá para desfazer e pede confirmação. O botão de excluir é vermelho e fica separado do de cancelar.

### H. Estados que toda lista precisa ter (P)

- **Carregando:** blocos cinza no formato do conteúdo.
- **Vazio:** ícone, uma frase e uma ação. Exemplo: "Nenhuma atividade ainda" e **Registrar treino**.
- **Sem internet:** faixa no topo, "Você está sem internet", mantendo o que já foi carregado.
- **Erro:** "Não deu para carregar" e **Tentar de novo**.

## 5. Movimento

| Momento | Como se move |
|---|---|
| Botão + | Some ao rolar para baixo e volta com mola ao rolar para cima, em 450 ms |
| + aberto | Gira 135° e passa pelas cores das modalidades em 2,4 s, em ciclo |
| Opções do menu | Sobem uma após a outra, com 45 ms de diferença |
| Novo post | Sobe de baixo em 420 ms |
| Barrinha das abas | Desliza em 350 ms |
| Medalha aberta | Gira no eixo vertical em 700 ms |
| Gráfico | A linha se desenha |

Com "Reduzir movimento" ligado no celular, tudo vira transição simples.

## 6. O que não desenhar

Fica fora desta versão: mensagens privadas, clubes, desafios, ranking ou posição no box, plano semanal de treino, dieta personalizada, calorias por foto, gravação de corrida ao vivo, contratação de personal, planos pagos, anúncios, edição de vídeo, conexão direta com Garmin e tema claro.

O app também não dá diagnóstico, não prescreve treino nem dieta e não mostra peso, sono ou batimentos para outras pessoas.

## 7. Conteúdo de exemplo

Usar os mesmos dados em todas as telas, para o conjunto parecer um app só. As pessoas são fictícias.

- **Dona da conta:** Marina Alves, @marina.move, "Corro de manhã, levanto peso à noite." 48 atividades, 312 seguidores, 187 seguindo.
- **Outras pessoas:** Rafael Lima (academia), Bia Torres (crossfit), Caio Nunes (casa).
- **Corrida:** "Corrida no parque", 8,2 km, 5'24"/km, 44:17, Parque Ibirapuera, São Paulo.
- **Treino:** "Pernas", 58 min, 18 séries, 6.240 kg. Agachamento livre, leg press e stiff.
- **Crossfit:** "Fran", 21-15-9 de thruster e barra fixa, 6:48, RX.
- **Casa:** 28 min, 5 exercícios, 4 dias seguidos.
- **Refeição:** almoço, 620 kcal, 42 g de proteína, 68 g de carboidrato, 20 g de gordura.
- **Semana de corrida:** 24,6 km, 2h15, 180 m de elevação.
- **Sequência:** 6 semanas seguidas. 4 dias seguidos, recorde de 11.
- **Próxima medalha:** Meia Camaleão, 12 de 21 km.

## 8. Como pedir os desenhos

Desenhar em partes dá um resultado melhor do que pedir tudo de uma vez. Anexar este documento, o logotipo e o ícone, e depois mandar um pedido por vez.

**Pedido 1, para fixar o estilo:**

> Você é o designer do Fitmeleon. Leia o documento anexado e siga as cores, letras e regras da seção 2 à risca. Use o logotipo anexado sem redesenhar. Desenhe primeiro só a tela A2 (Entrar), em 390 × 844, tema escuro, com todos os textos em português do Brasil. Faça 3 versões diferentes entre si.

**Pedidos seguintes, depois de escolher a versão:**

> Gostei da versão [número]. Mantendo exatamente o mesmo estilo, desenhe as telas [códigos]. Uma imagem por tela, em 390 × 844, com os dados de exemplo da seção 7. Não inclua nada da seção 6.

| Ordem | Telas |
|---|---|
| 1 | A2, A3, A4, A5 |
| 2 | A1, A6, A7, A8 |
| 3 | B1, B2 (um post de cada tipo) |
| 4 | B5, B6, B7 |
| 5 | F1, F2, F3, F4 |
| 6 | C1, C2, C3, C4 |
| 7 | C5, C6, C7, C8 |
| 8 | D1, D2, E1 |
| 9 | B3, B4, B8, B11 |
| 10 | F5, F6, F7, G1, G2, G3 |
| 11 | B9, B10, G4, G5 e os estados da seção H |

**Ao receber cada desenho, conferir:** textos sem erro, cores certas por modalidade, logotipo original, barra inferior igual em todas as telas e nada da seção 6.

**Para virar código:** salvar cada tela em PNG com o código no nome, como `A2-entrar.png`.
