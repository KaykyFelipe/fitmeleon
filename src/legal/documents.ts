/**
 * Textos legais do app. RASCUNHO: precisa de revisão de um advogado antes do lançamento.
 *
 * Ao mudar o conteúdo, aumente LEGAL_VERSION: o app pede um novo aceite a todas as pessoas.
 */
export const LEGAL_VERSION = '2027-01-05';
export const LEGAL_DATE = '2 de janeiro de 2027';

/** O site (site/montar.mjs) usa os mesmos textos e o mesmo contato. */
export const CONTACT = 'fitmeleon.app@gmail.com';

export type LegalSection = { title: string; paragraphs: string[] };
/** `final`: o texto não é jurídico e não espera revisão, como o dos créditos. */
export type LegalDocument = { title: string; intro: string; sections: LegalSection[]; final?: true };

export const TERMS: LegalDocument = {
  title: 'Termos de Uso',
  intro: 'Estas são as regras para usar o Fitmeleon. Ao aceitar, você concorda com elas.',
  sections: [
    {
      title: 'Leia primeiro: saúde',
      paragraphs: [
        'O Fitmeleon não substitui médico, nutricionista nem profissional de educação física. Metas, calorias, dietas, treinos e respostas do Leon são sugestões automáticas, feitas com o que você informa. Não são consulta, diagnóstico nem prescrição.',
        'Fale com um profissional antes de mudar treino ou alimentação. Isso é ainda mais importante se você tem menos de 18 anos, está grávida ou amamentando, tem diabetes, pressão alta, problema no coração, lesão, transtorno alimentar ou toma remédio.',
        'Se sentir dor, tontura, falta de ar ou mal-estar, pare e procure ajuda. Em emergência, ligue 192 (SAMU).',
      ],
    },
    {
      title: '1. O que é o Fitmeleon',
      paragraphs: [
        'O Fitmeleon é um app para registrar treinos e refeições e compartilhar sua evolução com outras pessoas.',
        `Estes termos valem para o aplicativo e para o site fitmeleon.com. Contato: ${CONTACT}.`,
      ],
    },
    {
      title: '2. Quem pode usar',
      paragraphs: [
        'Você precisa ter 16 anos ou mais. Se tem 16 ou 17, seu responsável precisa saber e concordar com o uso do app.',
        'No cadastro, você escolhe se a conta é privada ou pública. Privada já vem marcada, e dá para mudar em Editar perfil. Com a conta privada, você aceita ou recusa quem pede para seguir, e só quem você aceitou vê seus posts.',
        'Informe sua idade verdadeira. Se soubermos que ela é falsa, podemos suspender a conta.',
      ],
    },
    {
      title: '3. Sua conta',
      paragraphs: [
        'A conta é só sua: não venda, empreste nem crie uma no nome de outra pessoa. Use dados verdadeiros e proteja seu acesso. Se notar uso indevido, avise pelo contato.',
      ],
    },
    {
      title: '4. Metas, dietas e treinos',
      paragraphs: [
        'As contas do app são estimativas e podem ter erros em calorias, porções, distâncias, pesos e exercícios. Não garantimos que você vai emagrecer, ganhar massa ou alcançar outro resultado.',
        'Quando o objetivo é emagrecer, o app compara seu peso e sua altura com a faixa saudável para a sua idade. Se você já estiver nessa faixa, ele avisa e pergunta se é isso mesmo. Se seu peso já for baixo para a sua altura, ele não corta calorias. Esse aviso não é uma avaliação de saúde.',
        'Antes de montar uma dieta, o app pergunta sobre gravidez, amamentação, doença e transtorno alimentar. Se algo disso vale para você, ele não monta: procure um nutricionista.',
        'O app só considera as alergias e restrições que você informa. Confira sempre o rótulo e os ingredientes antes de comer.',
      ],
    },
    {
      title: '5. Inteligência artificial',
      paragraphs: [
        'O Leon e a foto do prato usam inteligência artificial. As respostas podem errar, mesmo quando parecem certas. Confira antes de seguir.',
        'Não use o Leon em emergência, para diagnóstico nem para decidir sobre remédios.',
        'Antes do primeiro envio, o app explica o que vai para os provedores de inteligência artificial e pede sua autorização. Não envie dados nem fotos de outras pessoas sem permissão.',
      ],
    },
    {
      title: '6. O que você publica',
      paragraphs: [
        'O que você publica continua sendo seu, e você responde por ele. Você autoriza o Fitmeleon, sem custo, a guardar, adaptar o formato e mostrar esse conteúdo dentro do app, para as pessoas que você escolheu. A autorização termina quando você apaga o conteúdo.',
        'Publique só o que você tem direito de usar, inclusive a música dos vídeos. Peça autorização a quem aparece nas suas fotos.',
        'Não usamos sua imagem nem seus posts em propaganda sem a sua autorização.',
        'Outras pessoas podem copiar ou fotografar a tela do que você mostra a elas. Pense nisso antes de publicar.',
      ],
    },
    {
      title: '7. O que não é permitido',
      paragraphs: [
        'Assediar, ameaçar, discriminar, expor dados de outras pessoas ou se passar por alguém.',
        'Publicar nudez, conteúdo sexual ou violência. Qualquer conteúdo que sexualize menores de 18 anos leva à exclusão da conta e é comunicado às autoridades.',
        'Incentivar transtorno alimentar, automutilação, jejum extremo ou desidratação, ou espalhar informação falsa sobre saúde.',
        'Vender ou divulgar anabolizantes, drogas ou remédios controlados. Aplicar golpes ou fazer spam.',
        'Registrar treino falso para subir no Ranking.',
        'Tentar acessar contas de outras pessoas, burlar a segurança ou coletar dados do app de forma automática.',
      ],
    },
    {
      title: '8. Denúncias e moderação',
      paragraphs: [
        `Você pode denunciar posts e comentários e bloquear pessoas dentro do app. Quem não tem conta também pode denunciar, pelo ${CONTACT}. Diga onde está o conteúdo e qual é o problema.`,
        'Podemos remover conteúdo e suspender ou encerrar contas que descumpram estes termos ou a lei. Em caso grave, isso pode acontecer sem aviso. Sempre que possível, informamos o motivo, e você pode pedir uma revisão pelo contato.',
      ],
    },
    {
      title: '9. Ranking',
      paragraphs: [
        'O Ranking é opcional. Você só aparece nele se tocar em Entrar no Ranking, e pode sair quando quiser. Podemos corrigir ou apagar números com erro ou falsos. Não há prêmio.',
      ],
    },
    {
      title: '10. Serviços de outras empresas',
      paragraphs: [
        'O app pode usar dados do Apple Saúde, do contador de passos do celular, de mapas e de arquivos do Hevy. Cada serviço tem suas próprias regras e pode mudar, falhar ou trazer números errados.',
      ],
    },
    {
      title: '11. Planos pagos',
      paragraphs: [
        'O Fitmeleon tem uma parte grátis. O Plus e o PRO são opcionais. Antes de contratar, você vê o que cada plano dá, o preço, o período e se há teste grátis.',
        'A compra é feita pela App Store ou pelo Google Play, que fazem a cobrança. O plano renova sozinho no fim de cada período, até você cancelar nas assinaturas da loja, pelo menos 24 horas antes da renovação. Se houver teste grátis, a cobrança começa no fim dele.',
        'Depois de cancelar, você usa o plano até o fim do período já pago.',
        'Você pode desistir em até 7 dias da contratação e receber o valor de volta, como garante o Código de Defesa do Consumidor. O pedido é feito na loja que cobrou. Se tiver dificuldade, fale com a gente.',
        'Excluir a conta ou apagar o app não cancela a assinatura. Cancele antes na loja.',
        'Mudança de preço é avisada antes e só vale a partir da renovação seguinte. Se um plano perder algo essencial, você pode cancelar e pedir de volta o valor do período que não usou.',
        'Quem tem menos de 18 anos só pode contratar com a autorização do responsável.',
      ],
    },
    {
      title: '12. O que é do Fitmeleon',
      paragraphs: [
        'O nome, a marca, o mascote, os desenhos, os textos e o código do app são do Fitmeleon ou de quem autorizou o uso. Você pode usar o app, mas não copiar, modificar, vender ou desmontar o código, fora o que a lei permite.',
        'As marcas dos produtos que aparecem na Dieta são dos donos delas e servem só para identificar o alimento. Não temos ligação com essas empresas.',
      ],
    },
    {
      title: '13. Funcionamento e responsabilidade',
      paragraphs: [
        'O app está em fase de testes. Ele pode mudar, falhar ou ficar fora do ar. Guarde uma cópia do que for importante para você.',
        'Dentro do que a lei permite, não respondemos por danos causados só por você ou por outras pessoas, como informação falsa no cadastro, atos de outros usuários, falhas da internet, do celular ou de serviços de outras empresas.',
        'Nada nestes termos retira direitos que a lei garante a você, como os do Código de Defesa do Consumidor.',
      ],
    },
    {
      title: '14. Encerrar a conta',
      paragraphs: [
        `Você pode excluir a conta quando quiser, em Configurações, Excluir conta. Ou escreva para ${CONTACT}, pelo e-mail da conta.`,
        'Excluir apaga perfil, treinos, percursos, peso, dieta, posts, fotos, comentários e curtidas, menos o que a lei mandar guardar. Não dá para desfazer.',
      ],
    },
    {
      title: '15. Mudanças, lei e contato',
      paragraphs: [
        'Se estes termos mudarem, o app mostra a nova versão e pede um novo aceite.',
        `Valem as leis do Brasil. Você pode recorrer à Justiça da cidade onde mora. Dúvidas e pedidos: ${CONTACT}.`,
      ],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  title: 'Política de Privacidade',
  intro:
    'Aqui explicamos quais dados o Fitmeleon usa, para quê e quais são os seus direitos pela Lei Geral de Proteção de Dados (LGPD).',
  sections: [
    {
      title: '1. Quem cuida dos seus dados',
      paragraphs: [
        `O Fitmeleon cuida dos dados usados no app. Contato para assuntos de privacidade: ${CONTACT}.`,
      ],
    },
    {
      title: '2. Dados que usamos',
      paragraphs: [
        'Conta: e-mail e, se você entrar com o Google, também nome e foto da conta Google. Sua senha é protegida pelo Firebase Authentication e nós não temos acesso a ela.',
        'Perfil e conteúdo: nome, bio, foto, posts, comentários, curtidas e quem você segue.',
        'Perguntas iniciais: nome completo, data de nascimento, sexo, por onde você nos conheceu, objetivo, modalidades, experiência, rotina de treino, refeições e preferências de alimentação.',
        'Corpo, só se você autorizar: silhueta, altura, peso, meta de peso, ritmo e alergias.',
        'Treinos: o que você registra no app.',
        'Alimentação: sua dieta, o que você anota que comeu, a água que bebeu e os alimentos que você cadastra.',
        'Dieta pela inteligência artificial, só se você tiver um plano e usar: suas respostas, o que você não come, suas metas do dia, suas refeições e quantas dietas você usou no mês.',
        'Foto do prato, só se você tiver um plano e usar: a foto, os alimentos e pesos que a inteligência artificial estimou e quantas fotos você usou no mês. A foto vai em tamanho menor, sem a hora, o lugar e o modelo do celular.',
        'Câmera: ao ler um código de barras, a imagem é lida no próprio celular e não sai dele.',
        'Ranking, só se você entrar: sua sequência de dias treinando, seu recorde e o tipo de treino que você mais faz, calculados a partir dos treinos que você registra ou importa de um arquivo. Treinos vindos do Apple Saúde não entram na conta.',
        'Localização, só quando você grava uma corrida, caminhada, pedalada ou trilha: o GPS mostra a força do sinal quando você abre a tela de gravar. Depois que você começa, ele grava o percurso, a distância e o tempo até você terminar, também com a tela apagada. Você pode recusar e usar o resto do app.',
        'Saúde: passos, treinos, percursos, distância e calorias do Apple Saúde, no iPhone, e os passos do contador do próprio celular, só se você conectar.',
        'Uso do app: o primeiro e o último dia em que você abriu, se foi no iPhone ou no Android e a versão do app.',
        'Plano: se você tem o Fitmeleon Plus ou o Fitmeleon PRO, desde quando e até quando.',
        'Denúncias: o post ou comentário denunciado, quem o publicou, quem denunciou, o motivo e o que foi decidido.',
        'Suspensão, só se a sua conta for suspensa: o motivo, o prazo e se você pode criar outra conta. Se não puder, guardamos também um código feito a partir do seu e-mail e outro que identifica o seu aparelho. Contas que não foram suspensas não têm esses códigos.',
        'Dados técnicos: endereço IP, tipo de aparelho e registros de acesso, usados para segurança e funcionamento.',
        'Cuidados com a saúde: antes de montar a dieta, o app pergunta sobre gravidez, amamentação, doença e transtorno alimentar. Se você marcar algum, ele não monta a dieta e a resposta não fica guardada. Se marcar nenhum, guardamos só a data.',
      ],
    },
    {
      title: '3. Para que usamos',
      paragraphs: [
        'Para criar e manter sua conta, mostrar suas atividades e seu conteúdo e fazer o app funcionar, conforme os Termos de Uso.',
        'Para calcular suas metas do dia e montar as dietas prontas com as respostas do cadastro. Essa conta é feita no seu celular.',
        'Para montar e mudar sua dieta com inteligência artificial, quando você pede. É uma sugestão, pode errar e não substitui um nutricionista.',
        'Para estimar, com inteligência artificial, os alimentos e as quantidades da foto do prato. É uma estimativa e pode errar: você confere e muda o que quiser antes de anotar.',
        'Para saber quantas pessoas usam o app e cuidar dos planos.',
        'Para montar o Ranking, que compara as sequências de treino de quem escolheu participar.',
        'Para proteger o app e as pessoas contra fraude e abuso e para cumprir obrigações da lei.',
        'Para analisar denúncias, suspender contas que descumprem os Termos de Uso e impedir que quem não pode criar outra conta volte com o mesmo e-mail ou o mesmo aparelho.',
        'Não vendemos seus dados e não usamos dados de saúde em anúncios.',
        'Para avisar quando o objetivo de emagrecer não combina com seu peso, sua altura e sua idade. Essa conta é feita no seu celular.',
      ],
    },
    {
      title: '4. Dados de saúde e do corpo',
      paragraphs: [
        'Dados de saúde e do corpo são sensíveis, e aceitar esta política não autoriza o uso deles. Cada autorização é pedida à parte. No cadastro, um aviso junto das perguntas sobre o seu corpo diz que responder autoriza o app a guardar silhueta, altura, peso, metas e alergias. Para ler a saúde do celular, o app pede a permissão quando você escolhe conectar. Você pode não informar ou recusar e continuar usando o app.',
        `Você pode retirar cada autorização quando quiser. A dos dados do corpo, escrevendo para ${CONTACT}, pelo e-mail da sua conta: apagamos silhueta, altura, peso, metas e alergias, e você continua usando o app. Excluir a conta também apaga tudo isso. Em Configurações, desligar as chaves de passos e, no iPhone, a de calorias faz o app parar de ler esses números.`,
        'Inteligência artificial: antes do primeiro envio, o app mostra o que vai ser enviado, para quem e para quê, e pede sua autorização. Na dieta, vão suas metas, suas refeições, suas respostas e o que você não come, o que inclui alergias e intolerâncias. Na foto do prato, vai a foto. Se não quiser enviar, monte a dieta ou anote à mão. Você pode retirar a autorização em Configurações.',
        'As respostas das perguntas iniciais ficam só no seu aparelho até você criar a conta e aceitar os termos. Depois, ficam numa área privada que só a sua conta acessa pelo app. A exceção é o primeiro nome, que pode aparecer para outras pessoas como explica a seção 5.',
        'Peso, sono e batimentos são sempre privados. Nada importado da saúde é publicado sozinho: só aparece para outras pessoas quando você toca em Postar.',
      ],
    },
    {
      title: '5. Quem pode ver',
      paragraphs: [
        'Nome, @, foto, bio, quem você segue, quem segue você e quantas atividades você tem podem ser vistos por quem tem conta no app, também com a conta privada. Desse número ficam de fora os treinos vindos de um app de saúde, e ele não diz quais foram os treinos. Com a conta privada, seus posts só aparecem para quem você aceitou como seguidor. Com a conta pública, cada post aparece para todos ou só para seus seguidores, como você escolher.',
        'Pelo link do seu perfil, qualquer pessoa vê na internet, mesmo sem conta, nome, @, foto, bio e os números de atividades, seguidores e seguindo. Isso vale também para a conta privada, e a página avisa que ela é privada e não mostra posts. Um post para todos também abre pelo link dele. Os posts só para seguidores não abrem no site. Pedimos aos buscadores que não mostrem essas páginas.',
        'Sua dieta, o que você come e a água que bebe aparecem só para você no app.',
        'Ranking: você só aparece se tocar em Entrar no Ranking. Quem tem conta no app vê seu nome, sua sequência, seu recorde e o tipo de treino que você mais faz. Com a conta privada, só vê quem você aceitou como seguidor. Peso, passos, sono e batimentos nunca aparecem.',
        'Para sair, toque em Sair do Ranking ou desligue Aparecer no Ranking, em Configurações. Seus dados saem dele na hora.',
        'Se você ainda não salvou um perfil, no Ranking, nos posts e nos comentários aparece o primeiro nome que você informou no cadastro.',
        'Quem administra o Fitmeleon vê, em um painel fechado, o uso do app e o plano de cada conta. Dados de saúde e do corpo não aparecem nele. O selo ao lado do nome, que mostra quem tem um plano, aparece para quem tem conta no app.',
        'Quando um post ou comentário é denunciado, quem administra o Fitmeleon pode ver esse conteúdo, mesmo que ele seja só para seguidores, e também quem denunciou e o motivo. O app não mostra à pessoa denunciada quem fez a denúncia.',
        'Se a sua conta for suspensa, só você e quem administra o Fitmeleon veem o motivo. Seus posts, seus comentários e seu lugar no Ranking deixam de aparecer para as outras pessoas durante a suspensão.',
        'Fotos e vídeos de posts podem ser abertos por qualquer pessoa com conta que tenha o link direto do arquivo.',
        'O percurso inteiro das suas atividades só aparece para você. Em atividades publicadas, o mapa esconde o começo e o fim.',
      ],
    },
    {
      title: '6. Com quem compartilhamos',
      paragraphs: [
        'Com empresas que fazem o app funcionar: Google Firebase (contas, banco de dados e arquivos) e Mapbox (mapas). Elas recebem só o necessário para o serviço.',
        'Com provedores de inteligência artificial, fora do Brasil, quando você pede a dieta. O pedido passa pelo nosso servidor. Não enviamos nome, e-mail, peso, altura nem idade.',
        'Com esses mesmos provedores, quando você envia uma foto do prato. A foto passa pelo nosso servidor e é tratada por eles fora do Brasil. Não enviamos seu nome, e-mail, peso, alergias nem outros dados da conta. Evite rostos e documentos na foto.',
        'Pelas regras desses provedores, o pedido da dieta e a foto não são usados para treinar a inteligência artificial sem autorização, e nós não demos essa autorização. Eles podem guardar os dois por até 30 dias, ou por mais tempo se houver suspeita de uso indevido ou se a lei mandar.',
        'Com autoridades, quando a lei obrigar.',
        'O banco de dados e os arquivos ficam em São Paulo. Algumas dessas empresas podem tratar dados, como os de login, em outros países.',
        'Se você contratar um plano, a App Store ou o Google Play cuida do pagamento. Não recebemos os dados do seu cartão, só a informação de que o plano está em dia.',
      ],
    },
    {
      title: '7. Por quanto tempo',
      paragraphs: [
        'Guardamos os dados enquanto sua conta existir. Se você pedir a exclusão, apagamos os dados, menos os que a lei mandar guardar. Os dados do corpo saem com a conta ou quando você retira a autorização.',
        'O pedido à inteligência artificial e a resposta dela são apagados do Fitmeleon assim que a dieta chega ou quando o pedido falha. A dieta e o que você respondeu ao Leon ficam na sua conta.',
        'A foto do prato não fica guardada no Fitmeleon: ela é apagada quando a resposta chega ou quando a análise falha. O que você anotou a partir dela fica na sua alimentação.',
        `Os registros de denúncias e de suspensão podem continuar guardados depois que a conta é excluída, para a segurança do app. Os códigos do e-mail e do aparelho valem enquanto durar a suspensão e são apagados se a conta for reativada. Você pode pedir a revisão da suspensão ou a remoção desses registros pelo ${CONTACT}.`,
      ],
    },
    {
      title: '8. Seus direitos',
      paragraphs: [
        'Você pode pedir confirmação de uso, acesso, correção, cópia, bloqueio ou exclusão dos seus dados, levar seus dados para outro serviço, saber com quem foram compartilhados e retirar um consentimento. Também pode pedir que uma pessoa revise uma decisão tomada só por computador.',
        `Para isso, inclusive para remover seus dados, escreva para ${CONTACT}, pelo e-mail da sua conta. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).`,
      ],
    },
    {
      title: '9. Menores de 18 anos',
      paragraphs: [
        'O Fitmeleon é para quem tem 16 anos ou mais. Se soubermos que uma conta é de alguém mais novo, ela será encerrada e os dados, apagados.',
        'Se você tem 16 ou 17, seu responsável precisa saber e concordar com o uso do app. Não usamos os dados de menores para propaganda.',
        `O responsável pode pedir informações, correção ou exclusão pelo ${CONTACT}.`,
      ],
    },
    {
      title: '10. Segurança',
      paragraphs: [
        'Protegemos os dados com conexão segura, regras de acesso no banco e acesso limitado de quem administra o app. Nenhum sistema é totalmente seguro. Se um vazamento puder causar risco ou dano a você, avisaremos você e a Autoridade Nacional de Proteção de Dados.',
      ],
    },
    {
      title: '11. Mudanças',
      paragraphs: [
        'Se esta política mudar, o app mostra a nova versão e registra uma nova confirmação.',
      ],
    },
  ],
};
