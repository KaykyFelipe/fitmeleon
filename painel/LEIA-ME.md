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

## O que protege

- **A lista de donos só muda pelo console do Firebase.** Nem o painel nem o app escrevem nela.
- **Quem decide é o banco**, e não a tela (`firebase/firestore.rules`, `isOwner`): a conta precisa estar na lista, ter entrado com o Google e há menos de 12 horas. Copiar o endereço ou o código do painel não abre nada.
- A sessão acaba ao fechar a aba ou depois de 15 minutos parada.
- Dos posts "Só seguidores", os donos só abrem o que tem o endereço em mãos, como o de uma denúncia. Não há lista deles.
- O painel **não lê** senha, e-mail, peso, dados do corpo, treinos nem respostas do cadastro. As regras recusam, também para os donos.
- Toda mudança de plano fica em **Registro**, com quem fez e quando, e não pode ser apagada pelo painel.

**Ligue a verificação em duas etapas** nas duas contas do Google. Quem entra na conta do Google de um dono entra no painel.

## Os números

- **Contas** são os perfis salvos no app, pela data em que foram criados.
- **Quem está usando** sai de `usage`, que o app marca uma vez por dia. Só conta quem abriu a versão do app que traz essa marca. A barra compara com todos os que já abriram essa versão.
- Se um número falhar, ele vira um traço e os outros aparecem.
- **Downloads** são digitados. Buscar sozinho pede uma chave da App Store e do Google Play guardada em um servidor.
- **Planos** são os dados pelo painel. A venda dentro do app ainda não existe.

## Mexer no painel

`painel.ts` são as telas, `ui.ts` as peças (ícones, selo, foto), `banco.ts` fala com o Firebase e `contas.ts` tem as contas, com testes. `npm run painel` monta em `painel/pronto`; o deploy faz isso sozinho.
