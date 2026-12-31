# Painel dos donos

Site fechado para os dois donos do Fitmeleon: usuários ativos, contas novas, planos, downloads e quem tem qual plano. Fica no Firebase Hosting do próprio projeto, sem servidor.

## Colocar no ar

1. Publique as regras do banco e o painel:

```bash
npx firebase deploy --only firestore:rules,hosting
```

2. Abra o endereço que aparece em **Hosting URL** e toque em **Entrar com o Google**, com a conta que você usa no app. O painel diz que ela não tem acesso e mostra o **código** dela.
3. No [console do Firebase](https://console.firebase.google.com), abra **Firestore Database** e crie a coleção `owners`. Dentro dela, um documento por dono: o **ID do documento** é o código do passo 2, e o campo é `name` (string), com o nome.
4. Recarregue o painel e entre de novo. O selo preto de dono aparece ao abrir o app, para quem já salvou o perfil.

Se a conta do app usa e-mail e senha com um endereço do Gmail, entrar com o Google no mesmo endereço leva à mesma conta.

**Entre com a mesma conta do app**: é ela que leva o selo de dono. Se entrou com a errada, apague o documento dela em `owners` e entre com a certa; o selo sai da antiga sozinho.

Para tirar um dono, apague o documento dele em `owners`. O selo sai quando a pessoa abrir o app ou o outro dono abrir o painel.

## Denúncias e suspensão

- Abra a denúncia para ver o que foi publicado, quem denunciou e o histórico da conta. **Arquivar** fecha sem punir.
- **Suspender a conta** pede o prazo, se a pessoa pode criar outra e o motivo, que ela lê no app. Vale na hora, mesmo com o app dela aberto. Para desfazer, abra a pessoa em **Contas suspensas** e toque em **Reativar a conta**.
- **Não pode criar outra** barra o mesmo e-mail e o mesmo celular. A marca do celular é feita quando a pessoa abre o app já suspensa. Quem usar outro celular e outro e-mail ainda consegue entrar: suspenda de novo.
- A tela de aviso existe a partir da versão do app que traz a suspensão. Nas versões antigas, as regras já impedem publicar, mas a pessoa só vê erros.

## Monitoramento e alertas

1. Publique as regras e o painel juntos, com o comando do começo desta página.
2. Abra **Monitoramento** e toque em **Conectar com o Google**. Use a conta que criou o projeto no Firebase; ela pode ser diferente da que você usa no app. Se o Google disser que não verificou o app, é o seu próprio painel: toque em **Avançado** e continue. Marque a permissão de monitoramento.
3. Se aparecer que o monitoramento está desligado, toque em **Ligar no Google**, ative e espere um minuto.
4. Em **Alertas por e-mail**, confira o endereço e toque em **Ligar**. O Google pede uma segunda autorização, porque agora o painel vai criar os alertas.
5. Toque em **Enviar um e-mail de teste**. Ele chega em até 10 minutos; veja também o spam.

- **A conexão vale cerca de uma hora** e some ao recarregar ou sair. Os alertas continuam, mesmo com o painel fechado.
- **Para outra pessoa ver os números,** dê a ela o papel **Leitor do Monitoring** no IAM do Google Cloud. Para mexer nos alertas, **Editor do Monitoring**. Para só receber os e-mails, basta incluir o endereço.
- **Banco fora do ar:** a cada 15 minutos, o Google procura de fora um documento que não existe. Se a resposta não for "não encontrado", ele avisa. São cerca de 500 leituras por dia, 1% da cota grátis.
- **Os números atrasam** alguns minutos, e o tamanho das fotos e dos vídeos é medido uma vez por dia. O dia da cota do Google vira de madrugada no Brasil; o painel conta as últimas 24 horas.
- **Preço:** o Google não cobra estes alertas antes de setembro de 2027. A partir daí, a tabela dele prevê US$ 0,35 por mês por condição: seriam 7, porque a de fora do ar não é cobrada, mais um valor pequeno pelas consultas. Confira em https://cloud.google.com/products/observability/pricing.
- **O que ele não vê:** defeito em uma tela do app ou app fechando sozinho.
- Os alertas do painel começam com "Fitmeleon:" no Google Cloud. Tirar o último e-mail apaga todos.

## IA

O topo da aba diz se a IA está conectada e quanto gastou no mês. **Ela ainda não aparece no aplicativo**: por enquanto, só o teste do painel gasta.

- **Ligar:** toque em **Conectar a VPS** ou, se ela já está ligada, em **Colocar a chave**. O passo a passo está em `ponte/LEIA-ME.md`.
- **Testar a IA** faz uma pergunta de verdade, com o modelo e o esforço **salvos** da função escolhida, e mostra o custo. Não escreva dados de pessoas na pergunta.
- **Modelo e esforço** são por função. O custo de mil pedidos é uma estimativa no esforço médio, com a tabela de preços da Anthropic de 30/12/2026 (`ponte/ia.ts`). O servidor usa o modelo mais novo de cada nome: quando sair um novo, confira a tabela.
- **Teto de gasto:** o servidor recusa o pedido que poderia passar dele. Para desligar tudo, ponha zero. A conta é nossa; coloque também um limite na conta da Anthropic.
- **Claude CLI na VPS** é a ferramenta com que vocês programam, à parte da IA do aplicativo.
- **A chave da API** não passa pelo painel. Ela fica só na VPS.

## O que protege

- **A lista de donos só muda pelo console do Firebase.** Nem o painel nem o app escrevem nela.
- **Quem decide é o banco**, e não a tela (`firebase/firestore.rules`, `isOwner`): a conta precisa estar na lista, ter entrado com o Google e há menos de 12 horas. Copiar o endereço ou o código do painel não abre nada.
- A sessão acaba ao fechar a aba ou depois de 15 minutos parada.
- Dos posts "Só seguidores", os donos só abrem o que tem o endereço em mãos, como o de uma denúncia. Não há lista deles.
- O painel **não lê** senha, e-mail, peso, dados do corpo, treinos nem respostas do cadastro. As regras recusam, também para os donos.
- A autorização do Monitoramento fica só na memória da aba. Quem decide se a conta pode ver o projeto é o Google.
- Toda mudança de plano fica em **Registro**, com quem fez e quando, e não pode ser apagada pelo painel.

**Ligue a verificação em duas etapas** nas duas contas do Google. Quem entra na conta do Google de um dono entra no painel.

## Os números

- **Contas** são os perfis salvos no app, pela data em que foram criados.
- **Quem está usando** sai de `usage`, que o app marca uma vez por dia. Só conta quem abriu a versão do app que traz essa marca. A barra compara com todos os que já abriram essa versão.
- Se um número falhar, ele vira um traço e os outros aparecem.
- **Downloads** são digitados. Buscar sozinho pede uma chave da App Store e do Google Play guardada em um servidor.
- **Planos** são os dados pelo painel. A venda dentro do app ainda não existe.

## Mexer no painel

`painel.ts` são as telas, `ui.ts` as peças (ícones, selo, foto), `banco.ts` fala com o Firebase, `nuvem.ts` com o Cloud Monitoring, e `contas.ts`, `limites.ts` e `ia.ts` têm as contas, os alertas e as escolhas da IA, com testes. `npm run painel` monta em `painel/pronto`; o deploy faz isso sozinho.
