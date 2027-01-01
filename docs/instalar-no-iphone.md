# Instalar no iPhone pelo Sideloadly

Gera um `.ipa` do Fitmeleon e instala no iPhone com um Apple ID comum, sem conta paga da Apple. Funciona a partir do Windows.

A Apple só permite compilar app de iPhone em um Mac. Por isso a compilação roda num Mac emprestado. Há dois caminhos, e o `.ipa` sai igual:

- **Pelo GitHub:** sem limite mensal, porque o repositório é público. Compila o que já está na `main`.
- **Pelo Expo:** compila o que está no seu computador, mesmo sem enviar. O plano grátis tem um número limitado de gerações por mês.

## Pelo GitHub
**Uma vez:**
1. No GitHub, abra o repositório → **Settings → Secrets and variables → Actions → New repository secret**.
2. Em **Name**, escreva `ENV_DO_APP`. Em **Secret**, cole o conteúdo inteiro do seu `.env`. Toque em **Add secret**.

Não tem o `.env` neste computador? Se ele já foi enviado ao Expo, baixe de volta (não gasta geração):
```bash
npx eas-cli@latest env:pull preview --path .env
```

**A cada app novo:**
1. Aba **Actions → Gerar o app para iPhone → Run workflow**, com a `main` escolhida.
2. Quando terminar, abra a execução e baixe **Fitmeleon-iPhone**, no fim da página. Descompacte: o `.ipa` está dentro.
3. Siga para o passo 3, Instalar.

O arquivo fica no ar por três dias. Como o repositório é público, qualquer pessoa com conta no GitHub pode baixá-lo nesse tempo. Dentro dele só vão as chaves públicas do Firebase e do mapa, que já fazem parte de todo app instalado; quem protege os dados são as regras de acesso.

As regras do Firebase continuam sendo publicadas do seu computador, como no passo 1.

# Pelo Expo

## 1. Preparar (uma vez)
Precisa de Node.js 22, de uma conta grátis no [Expo](https://expo.dev) e do arquivo `.env` preenchido (veja `docs/como-rodar.md`). Rode dentro da pasta do projeto:

```bash
npm install
```
```bash
npx eas-cli@latest login
```
```bash
npx eas-cli@latest init
```
O `init` liga o projeto à sua conta e grava o identificador no `app.json`.

Antes de enviar, apague do `.env` as linhas sem valor (como `EXPO_PUBLIC_FORCE_MOTION=`): o Expo recusa variável vazia. As seis linhas `EXPO_PUBLIC_FIREBASE_*` precisam estar preenchidas. Para o mapa de ruas da corrida e do feed, preencha também `EXPO_PUBLIC_MAPBOX_TOKEN` (veja `docs/como-rodar.md`): sem ele, aparece só o desenho do percurso.

Envie as variáveis do `.env` ao Expo. O `.env` não vai junto com o projeto e, sem elas, o app abre sem conexão com o Firebase:
```bash
npx eas-cli@latest env:push preview --path .env
```

Confira se as seis chaves do Firebase chegaram, porque elas entram no app na hora da compilação:
```bash
npx eas-cli@latest env:list preview
```

Publique também as regras de acesso, uma vez e sempre que elas mudarem. Sem isso, o app não consegue postar nem abrir o Ranking. Gerar o app não publica as regras:
```bash
npx firebase deploy --only firestore:rules,firestore:indexes
```
As fotos dos posts e a foto de perfil precisam também do Storage ativo, que pede o plano Blaze (veja `docs/como-rodar.md`). Sem ele, dá para postar sem foto e usar o perfil só com a inicial do nome:
```bash
npx firebase deploy --only storage
```

## 2. Gerar o .ipa
```bash
npx eas-cli@latest build --platform ios --profile sideload
```
No fim aparece um link. Abra e baixe o `.ipa`. O plano grátis dá 15 compilações de iPhone por mês, com fila.

## 3. Instalar
1. Instale o [Sideloadly](https://sideloadly.io) e, no Windows, o iTunes e o iCloud baixados do site da Apple (não os da Microsoft Store).
2. Ligue o iPhone no cabo e toque em **Confiar**.
3. Arraste o `.ipa` para o Sideloadly, digite o seu Apple ID e clique em **Start**. Não marque a opção de remover extensões: é uma extensão que desenha a Ilha Dinâmica.
4. No iPhone, em **Ajustes → Privacidade e Segurança**, ligue o **Modo de Desenvolvedor** e reinicie.
5. Em **Ajustes → Geral → VPN e Gerenciamento de Dispositivo**, confie no seu Apple ID.

## 4. Atualizar sem compilar de novo
Quando só mudaram telas, textos, cores, regras, imagens ou sons, o `.ipa` novo sai do seu próprio computador, em cerca de um minuto, sem Expo nem GitHub. A parte nativa vem de um `.ipa` que você já tem, a base.

Na primeira vez, aponte a base: um `.ipa` do Fitmeleon que já funcione no iPhone, gerado a partir do código nativo atual:
```bash
npm run ipa -- "C:\Users\voce\Downloads\Fitmeleon.ipa"
```
O comando confere se a base tem as mesmas bibliotecas nativas do projeto. Se não tiver, ele para e pede uma base nova: misturar versões faz o app fechar sozinho. Bases geradas antes de 27/12/2026 não servem mais.

O `dist/Fitmeleon.ipa` que este comando gera tem a mesma parte nativa da base: usá-lo como base não traz nada novo. Quando falta na base uma peça nativa do próprio Fitmeleon (pasta `modules/`), o app abre e o resto funciona, e o comando avisa no fim quais faltam.

Ela fica guardada em `.ipa/`, fora do git. Das próximas vezes, basta:
```bash
npm run ipa
```
O comando traz antes as novidades da `main` do GitHub, então não precisa de `git pull`. O que você mudou na pasta e ainda não enviou continua lá. Se você e o GitHub mudaram as mesmas linhas, ele para sem mexer em nada e diz em quais arquivos. Para usar o código como está: `npm run ipa -- --sem-atualizar`.

O resultado fica em `dist/Fitmeleon.ipa`. Siga o passo 3 e instale por cima, sem apagar o app.

Ícone e imagem de abertura novos não impedem a geração, mas só aparecem com uma base nova; o comando avisa.

Biblioteca nativa nova, permissão ou versão nova do Expo pedem uma base nova, compilada num Mac (passo 2). O comando percebe a mudança, para e mostra o que mudou. Se ela não afeta o iPhone, use `npm run ipa -- --mesmo-assim`.

## Limites do Apple ID grátis
- O app para de abrir depois de 7 dias. Instale o mesmo `.ipa` de novo, sem apagar o app, para manter os dados.
- Até 3 apps instalados assim por iPhone.
- **Não conte com o app Saúde nem com avisos por push:** as duas dependem de permissões que entram na assinatura, e este `.ipa` sai sem assinatura. Para testar essas partes, use a versão de desenvolvimento com conta paga da Apple.
- **Entrar com a Apple também não funciona neste `.ipa`,** pelo mesmo motivo. Deixe `EXPO_PUBLIC_APPLE_LOGIN` vazio. O Google funciona, com `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` preenchido (veja `docs/como-rodar.md`).
- **Os passos funcionam mesmo assim:** se o Apple Saúde não responder, o app abre no lugar o pedido do contador do próprio iPhone, que não depende da assinatura. Ele mostra os últimos sete dias.
