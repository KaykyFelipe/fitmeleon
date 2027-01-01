/**
 * Textos legais do app. RASCUNHO: precisa de revisão de um advogado antes do lançamento.
 *
 * Ao mudar o conteúdo, aumente LEGAL_VERSION: o app pede um novo aceite a todas as pessoas.
 */
export const LEGAL_VERSION = '2027-01-01';
export const LEGAL_DATE = '1º de janeiro de 2027';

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
      title: '1. O que é o Fitmeleon',
      paragraphs: [
        'O Fitmeleon é um app para registrar treinos e refeições e compartilhar sua evolução com outras pessoas.',
        'O app está em fase de testes. Recursos podem mudar, falhar ou ser retirados.',
      ],
    },
    {
      title: '2. Quem pode usar',
      paragraphs: [
        'Você precisa ter 18 anos ou mais.',
        'Use dados verdadeiros no cadastro e proteja seu acesso. Se notar uso indevido da sua conta, avise pelo contato no fim deste texto.',
      ],
    },
    {
      title: '3. Saúde e segurança',
      paragraphs: [
        'O Fitmeleon não é um serviço médico. Ele não faz diagnóstico, não prescreve treino nem dieta e não substitui profissionais de saúde, educação física ou nutrição.',
        'Consulte um profissional antes de começar ou mudar treinos e alimentação, principalmente se você tem alguma condição de saúde. Pare e procure ajuda se sentir dor, tontura ou mal-estar.',
        'Distâncias, calorias e outros números são estimativas e podem ter erros.',
      ],
    },
    {
      title: '4. O que você publica',
      paragraphs: [
        'O que você publica continua sendo seu. Você autoriza o Fitmeleon, sem custo, a guardar, adaptar o formato e mostrar esse conteúdo dentro do app, para as pessoas que você escolheu. A autorização termina quando você apaga o conteúdo.',
        'Publique só o que você tem direito de usar e respeite a imagem das pessoas que aparecem nas suas fotos e vídeos.',
      ],
    },
    {
      title: '5. O que não é permitido',
      paragraphs: [
        'Assédio, ameaça, discriminação, nudez, violência, golpes, spam ou se passar por outra pessoa.',
        'Incentivar transtornos alimentares, automutilação ou o uso de substâncias ilegais.',
        'Tentar acessar dados de outras pessoas, burlar a segurança ou coletar dados do app de forma automática.',
      ],
    },
    {
      title: '6. Moderação',
      paragraphs: [
        'Podemos remover conteúdo e suspender ou encerrar contas que descumpram estes termos. Sempre que possível, vamos informar o motivo, e você pode pedir uma revisão pelo contato.',
      ],
    },
    {
      title: '7. Preço',
      paragraphs: [
        'O Fitmeleon é gratuito nesta versão. Se surgir um plano pago, ele será opcional e o preço será mostrado antes da contratação.',
      ],
    },
    {
      title: '8. Remover seus dados e encerrar a conta',
      paragraphs: [
        `Você pode deixar de usar o app quando quiser. Para remover seus dados ou excluir a conta inteira, escreva para ${CONTACT}, pelo e-mail que você usa para entrar no app, e diga o que quer remover. Podemos fazer uma pergunta para confirmar que é você.`,
        'Excluir a conta apaga perfil, treinos, percursos, peso, posts, fotos, comentários e curtidas, menos o que a lei mandar guardar. Não dá para desfazer.',
        `Os dados do corpo (silhueta, altura, peso, metas e alergias) saem quando você exclui a conta, em Configurações, ou quando você pede para ${CONTACT}, sem precisar excluir a conta.`,
      ],
    },
    {
      title: '9. Responsabilidade',
      paragraphs: [
        'Trabalhamos para manter o app funcionando, mas não garantimos que ele fique sempre disponível ou livre de erros. Nada nestes termos retira direitos que a lei garante a você, como os do Código de Defesa do Consumidor.',
      ],
    },
    {
      title: '10. Mudanças e lei aplicável',
      paragraphs: [
        'Se estes termos mudarem, o app mostra a nova versão e pede um novo aceite.',
        'Valem as leis do Brasil. Você pode recorrer à Justiça da cidade onde mora.',
      ],
    },
    { title: '11. Contato', paragraphs: [`Dúvidas, denúncias, remoção de dados e outros pedidos: ${CONTACT}.`] },
  ],
};

export const PRIVACY: LegalDocument = {
  title: 'Política de Privacidade',
  intro:
    'Aqui explicamos quais dados o Fitmeleon usa, para quê e quais são os seus direitos pela Lei Geral de Proteção de Dados (LGPD).',
  sections: [
    {
      title: '1. Quem cuida dos seus dados',
      paragraphs: [`O Fitmeleon cuida dos dados usados no app. Contato para assuntos de privacidade: ${CONTACT}.`],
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
        'Ranking: sua sequência de dias treinando, seu recorde e o tipo de treino que você mais faz, calculados a partir dos treinos que você registra ou importa de um arquivo. Treinos vindos do Apple Saúde não entram na conta.',
        'Localização, só quando você grava uma corrida, caminhada, pedalada ou trilha: o GPS mostra a força do sinal quando você abre a tela de gravar. Depois que você começa, ele grava o percurso, a distância e o tempo até você terminar, também com a tela apagada. Você pode recusar e usar o resto do app.',
        'Saúde: passos, treinos, percursos, distância e calorias do Apple Saúde, no iPhone, e os passos do contador do próprio celular, só se você conectar.',
        'Uso do app: o primeiro e o último dia em que você abriu, se foi no iPhone ou no Android e a versão do app.',
        'Plano: se você tem o Fitmeleon Plus ou o Fitmeleon PRO, desde quando e até quando.',
        'Denúncias: o post ou comentário denunciado, quem o publicou, quem denunciou, o motivo e o que foi decidido.',
        'Suspensão, só se a sua conta for suspensa: o motivo, o prazo e se você pode criar outra conta. Se não puder, guardamos também um código feito a partir do seu e-mail e outro que identifica o seu aparelho. Contas que não foram suspensas não têm esses códigos.',
        'Dados técnicos: endereço IP, tipo de aparelho e registros de acesso, usados para segurança e funcionamento.',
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
        'Para montar o Ranking, que compara as sequências de treino de quem usa o app.',
        'Para proteger o app e as pessoas contra fraude e abuso e para cumprir obrigações da lei.',
        'Para analisar denúncias, suspender contas que descumprem os Termos de Uso e impedir que quem não pode criar outra conta volte com o mesmo e-mail ou o mesmo aparelho.',
        'Não vendemos seus dados e não usamos dados de saúde em anúncios.',
      ],
    },
    {
      title: '4. Dados de saúde e do corpo',
      paragraphs: [
        'Dados de saúde e do corpo são sensíveis. Fora a dieta pela inteligência artificial e a foto do prato, explicadas abaixo, aceitar esta política não autoriza o uso deles. No cadastro, um aviso junto das perguntas sobre o seu corpo diz que responder autoriza o app a guardar silhueta, altura, peso, metas e alergias. Para ler a saúde do celular, o app pede a permissão quando você escolhe conectar. Você pode não informar ou recusar e continuar usando o app.',
        `Você pode retirar cada autorização quando quiser. A dos dados do corpo, escrevendo para ${CONTACT}, pelo e-mail da sua conta: apagamos silhueta, altura, peso, metas e alergias, e você continua usando o app. Excluir a conta também apaga tudo isso. Em Configurações, desligar as chaves de passos e, no iPhone, a de calorias faz o app parar de ler esses números.`,
        'Dieta pela inteligência artificial: ao aceitar esta política e pedir a dieta ao Leon, você autoriza o envio do que você não come, o que inclui alergias e intolerâncias. Se não quiser enviar, monte sua dieta à mão.',
        'Foto do prato: ao aceitar esta política e tocar em Pode analisar?, você autoriza o envio daquela foto. Se não quiser enviar, anote à mão.',
        'As respostas das perguntas iniciais ficam só no seu aparelho até você criar a conta e aceitar os termos. Depois, ficam numa área privada que só a sua conta acessa pelo app. A exceção é o primeiro nome, que pode aparecer para outras pessoas como explica a seção 5.',
        'Peso, sono e batimentos são sempre privados. Nada importado da saúde é publicado sozinho: só aparece para outras pessoas quando você toca em Postar.',
      ],
    },
    {
      title: '5. Quem pode ver',
      paragraphs: [
        'Seu perfil básico pode ser visto por quem tem conta no app. Cada post aparece para todos ou só para seus seguidores, como você escolher.',
        'Sua dieta, o que você come e a água que bebe aparecem só para você no app.',
        'Ranking: quando você tem uma sequência de treinos, você entra nele automaticamente. Quem tem conta no app vê seu nome, sua sequência, seu recorde e o tipo de treino que você mais faz. Com a conta privada, só vê quem você aceitou como seguidor. Peso, passos, sono e batimentos nunca aparecem.',
        'Para sair do Ranking, desligue Aparecer no Ranking, em Configurações. Seus dados saem dele na hora, e você não volta a menos que ligue de novo.',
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
        'Com empresas que fazem o app funcionar: Google Firebase (contas, banco de dados e arquivos), Mapbox (mapas) e Expo (avisos no celular). Elas recebem só o necessário para o serviço.',
        'Com provedores de inteligência artificial, fora do Brasil, quando você pede a dieta. O pedido passa pelo nosso servidor. Não enviamos nome, e-mail, peso, altura nem idade.',
        'Com esses mesmos provedores, quando você envia uma foto do prato. A foto passa pelo nosso servidor e é tratada por eles fora do Brasil. Não enviamos seu nome, e-mail, peso, alergias nem outros dados da conta. Evite rostos e documentos na foto.',
        'Pelas regras desses provedores, o pedido da dieta e a foto não são usados para treinar a inteligência artificial sem autorização, e nós não demos essa autorização. Eles podem guardar os dois por até 30 dias, ou por mais tempo se houver suspeita de uso indevido ou se a lei mandar.',
        'Com autoridades, quando a lei obrigar.',
        'O banco de dados e os arquivos ficam em São Paulo. Algumas dessas empresas podem tratar dados, como os de login, em outros países.',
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
        'Você pode pedir confirmação de uso, acesso, correção, cópia ou exclusão dos seus dados, saber com quem foram compartilhados e retirar um consentimento.',
        `Para isso, inclusive para remover seus dados, escreva para ${CONTACT}, pelo e-mail da sua conta. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).`,
      ],
    },
    {
      title: '9. Idade mínima',
      paragraphs: ['O Fitmeleon é para maiores de 18 anos. Se soubermos que uma conta é de alguém mais novo, ela será encerrada.'],
    },
    {
      title: '10. Mudanças',
      paragraphs: ['Se esta política mudar, o app mostra a nova versão e registra uma nova confirmação.'],
    },
  ],
};
