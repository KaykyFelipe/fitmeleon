# Como rodar o Fitmeleon

## 1. Pré-requisitos
- Node.js 22 ou superior.
- Conta no [Firebase](https://console.firebase.google.com) e no [Expo](https://expo.dev) (para gerar o app de desenvolvimento).
- Para rodar os testes das regras do banco: Java 25 ou superior (exigência do emulador do Firebase).

## 2. Instalar
```bash
npm install
```

## 3. Criar o projeto no Firebase (uma vez)
O projeto de desenvolvimento já existe: **`fitmeleon-a08e3`** (dono: Kayky). Quem desenvolve pede acesso a ele em **Configurações → Usuários e permissões**. Os passos abaixo ficam como registro, ou para criar o projeto de lançamento:

1. No Console do Firebase, crie um projeto.
2. **Firestore Database** → Criar banco → modo produção → local **`southamerica-east1` (São Paulo)**.
3. **Authentication** → Começar → ative **E-mail/senha** (criar conta e entrar) e **Google** (usado só no navegador por enquanto; pede um nome público e um e-mail de suporte).
4. **Storage** → Começar → mesmo local. O Storage e as Cloud Functions pedem o plano **Blaze** (paga pelo uso, com cota grátis).
5. **Configurações do projeto → Seus apps → Web (`</>`)** → registre um app e copie a configuração.
6. Copie `.env.example` para `.env` e preencha com esses valores.

## 4. Publicar as regras de segurança
```bash
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes,storage
```
O arquivo `.firebaserc` já aponta os comandos para o `fitmeleon-a08e3`. O ID do projeto não é segredo: ele também aparece no `.env` e no próprio app.

## 5. Ligar o mapa de ruas (uma vez)
1. Crie uma conta em [mapbox.com](https://account.mapbox.com). O cadastro pode pedir um cartão. A cota grátis cobre 25 mil pessoas por mês no app e 50 mil imagens por mês no feed.
2. Na página inicial da conta, copie o **Default public token**, que começa com `pk.`. Ele pode ficar dentro do app. O que começa com `sk.` é secreto e não é usado aqui.
3. No `.env`, preencha `EXPO_PUBLIC_MAPBOX_TOKEN=` com ele.

O mapa é uma biblioteca nativa: precisa de um app novo no celular. Sem o token, ou no navegador, a corrida mostra só o desenho do percurso.

## 6. Ver o app
- **Visual rápido no navegador:** `npm run web`. Serve para conferir telas; a saúde do celular não funciona no navegador. Se o computador estiver com as animações desligadas, o app também desliga as dele; para vê-las mesmo assim, use `EXPO_PUBLIC_FORCE_MOTION=1` no `.env`.
  O neon é desenhado pelo Skia, que no navegador precisa do arquivo `public/canvaskit.wasm`. O `npm run web` copia esse arquivo sozinho. Se abrir o app com `npx expo start` e apertar `w`, rode antes `npx setup-skia-web public`.
- **Peças em neon:** Configurações → **Vitrine**, só no desenvolvimento. Mostra cada peça acesa, apagada e sem movimento.
- **Perfil cheio, com dados de exemplo:** Perfil → engrenagem → **Dados de exemplo**. Só aparece no desenvolvimento, vale até recarregar e não grava nada.
- **No celular:** as bibliotecas de saúde não rodam no Expo Go, então o app precisa de uma versão de desenvolvimento:
  ```bash
  npx eas-cli@latest login
  npx eas-cli@latest build --profile development --platform ios      # ou android
  ```
  Instale o app gerado no celular e depois rode `npx expo start` para carregar o código. Quando um pull request traz uma biblioteca nativa nova, como o Skia, o `expo-haptics`, o mapa, o contador de passos, os sons e o Compartilhar treino, gere e instale de novo.
- **No iPhone sem conta paga da Apple:** siga `docs/instalar-no-iphone.md`.
- **No Android, com o app completo:** siga `docs/instalar-no-android.md`.
- **Testar a leitura da saúde e os passos:** siga `docs/prova-saude.md`.

## 7. Verificações
```bash
npm run typecheck     # tipos do TypeScript
npm run lint          # padrões de código
npm run test:unit     # funções de percurso (corte de 200 m, percurso no mapa)
npm run test:rules    # regras do Firestore no emulador (precisa de Java 25)
```
