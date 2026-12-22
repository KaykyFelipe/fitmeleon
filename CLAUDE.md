# Fitmeleon — regras de trabalho

## Fluxo
- Toda mudança vai numa branch `claude/<assunto>` e chega como **pull request** para o Kayky aprovar. Nunca faça commit nem push direto na `main`.
- Um pull request por assunto, pequeno o bastante para revisar. A descrição diz o que mudou, como testar e o que ficou de fora.
- Não use subagentes. Todo o trabalho é feito nesta conversa.
- Escreva em português do Brasil: código pode ter nomes em inglês, mas textos do app, documentos e PRs são em português.

## Fonte da verdade
- `docs/especificacao.md` define o escopo, as telas, as regras e os dados da versão 1. Quando um pedido mudar algo dela, atualize o documento no mesmo PR.
- `docs/decisoes.md` registra cada decisão do cliente, com data.

## Tecnologia
- App: Expo SDK 58, React Native, TypeScript estrito, Expo Router.
- Servidor: Firebase (Authentication, Cloud Firestore, Cloud Storage, Cloud Functions), região `southamerica-east1` (São Paulo).
- Mapa: Mapbox. Avisos: Expo Push.
- As bibliotecas de saúde não rodam no Expo Go: o app usa uma versão de desenvolvimento (development build).

## Regras que não se quebram
- Dado de saúde é dado sensível (LGPD). Peso, sono e batimentos são sempre privados.
- Regras de acesso ficam nas Security Rules do Firestore e do Storage, não só no app.
- Nenhuma chave secreta no repositório. Configuração pública do Firebase vai em variáveis `EXPO_PUBLIC_*` no `.env` (fora do git).
- Nada importado da saúde é publicado sozinho: a pessoa sempre toca em Postar.
