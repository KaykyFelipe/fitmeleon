# Prova da saúde: roteiro de teste no celular

Objetivo da etapa 1 (especificação, seção 10): **uma corrida real aparece com mapa num iPhone e num Android.**

## Antes de começar
- Tenha pelo menos uma corrida **com GPS** nos últimos 30 dias, gravada pelo relógio ou por um app de corrida (Strava, Nike Run Club, Apple Watch, Samsung Health etc.).
- Opcional: coloque `EXPO_PUBLIC_MAPBOX_TOKEN` no `.env` para ver o mapa de ruas (veja `docs/como-rodar.md`). Sem token, o app desenha só a linha do percurso.
- Gere e instale o app de desenvolvimento (veja `docs/como-rodar.md`, passo 5). O Expo Go não serve: as bibliotecas de saúde precisam do app próprio.

## iPhone (Apple Saúde)
1. Abra o app → **Perfil → Conexões de saúde**.
2. Toque em **Conectar ao Apple Saúde** e permita a leitura de Treinos, Percursos de treino, Distância e Energia ativa.
3. **Esperado:** a lista de corridas, cada uma com distância, ritmo, tempo e o mapa do percurso.
4. Se aparecer "Nenhum dado recebido": no app Saúde, vá em **Compartilhamento → Apps → Fitmeleon** e ligue tudo. A Apple não avisa o app quando a leitura é negada.

## Android (Health Connect)
1. Abra o app → **Perfil → Conexões de saúde**.
2. Toque em **Conectar ao Health Connect** e permita Exercício, Distância e Calorias.
3. **Esperado:** a lista de corridas. Corridas gravadas por outro app mostram o botão **Mostrar percurso**.
4. Toque em **Mostrar percurso** e autorize. **Esperado:** o mapa aparece.

## O que anotar e me mandar
- Aparelho e sistema (ex.: iPhone 15, iOS 26; Galaxy S24, Android 15).
- App ou relógio que gravou a corrida.
- Print da lista com o mapa, ou o texto do erro que apareceu.

## Limites já conhecidos
- **Garmin pelo Apple Saúde** chega sem percurso: o Garmin não envia o mapa ao Apple Saúde.
- **Health Connect** só entrega os últimos 30 dias sem uma permissão extra.
- No iPhone, o percurso pode chegar alguns minutos depois do treino, quando o relógio termina de sincronizar.
