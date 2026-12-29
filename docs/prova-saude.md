# Prova da saúde: roteiro de teste no celular

Objetivo da etapa 1 (especificação, seção 10): **uma corrida real aparece com mapa num iPhone.**

No Android, esta versão não lê o Health Connect: o roteiro dele cobre só os passos do contador do celular.

## Antes de começar
- Tenha pelo menos uma corrida **com GPS** nos últimos 30 dias, gravada pelo relógio ou por um app de corrida (Strava, Nike Run Club, Apple Watch, Samsung Health etc.).
- Opcional: coloque `EXPO_PUBLIC_MAPBOX_TOKEN` no `.env` para ver o mapa de ruas (veja `docs/como-rodar.md`). Sem token, o app desenha só a linha do percurso.
- Gere e instale o app de desenvolvimento (veja `docs/como-rodar.md`, passo 7). O Expo Go não serve: as bibliotecas de saúde precisam do app próprio.

## iPhone (Apple Saúde)
1. Abra o app → **Perfil → Configurações (engrenagem) → Corridas com percurso**.
2. Toque em **Conectar ao Apple Saúde** e permita a leitura de Treinos, Percursos de treino, Distância e Energia ativa.
3. **Esperado:** a lista de corridas, cada uma com distância, ritmo, tempo e o mapa do percurso.
4. App instalado com conta grátis da Apple: a linha Corridas com percurso não aparece. No lugar das chaves do Apple Saúde fica **Sem acesso nesta instalação**, que explica o motivo. O resto deste roteiro do iPhone precisa da conta paga.
5. Se aparecer "Nenhum dado recebido": no app Saúde, vá em **Compartilhamento → Apps → Fitmeleon** e ligue tudo. A Apple não avisa o app quando a leitura é negada.

## Passos e calorias do dia
Precisa de um app novo no celular: o contador é uma biblioteca nativa. Faça com a sua conta e com os dados de exemplo desligados.

**iPhone**
1. **Treinos → Musculação → cartão Passos.** A tela do Apple Saúde abre na hora. Libere Passos, Treinos e Energia ativa.
2. **Esperado:** o número do cartão é o mesmo do app Saúde para hoje. Ande um pouco: em até meio minuto ele muda, sem sair da tela.
3. Volte um dia pela seta. **Esperado:** os passos de ontem, iguais aos do app Saúde.
4. App instalado sem conta paga da Apple: no lugar do Apple Saúde, abre o pedido do iPhone para **Movimento e Preparo Físico**. Permita. **Esperado:** passos de hoje e dos últimos seis dias.
5. Com relógio: num dia com treino gravado no relógio e no Fitmeleon no mesmo horário, o mostrador **Calorias** traz as do relógio.

**Android, de qualquer marca**
1. Toque no **cartão Passos**. Abre o pedido de **Atividade física**. Permita.
2. Logo depois de ligar aparece um traço: ande um pouco e volte. **Esperado:** os passos andam, mesmo com o app fechado, a partir do momento em que você ligou.
3. **Configurações → Passos:** só a chave **Contador do celular**, sem Health Connect, Samsung Health nem calorias.
4. Quem já tinha ligado o Health Connect em um app de teste mais antigo: o cartão volta a mostrar "Conectar". Toque e permita de novo.

**Desligar:** Configurações → desligue a chave **Passos do Apple Saúde** ou **Contador do celular**. **Esperado:** o cartão volta a "Conectar", e o registro da retirada aparece em `consents`.

## O que anotar e me mandar
- Aparelho e sistema (ex.: iPhone 15, iOS 26; Galaxy S24, Android 15).
- App ou relógio que gravou a corrida.
- Print da lista com o mapa, ou o texto do erro que apareceu.
- Nos passos: o número do Fitmeleon e o do app Saúde ou Samsung Health, no mesmo minuto. No Android, eles não ficam iguais: o Fitmeleon conta só a partir de quando foi ligado, e só o que o celular sente.

## Limites já conhecidos
- **Garmin pelo Apple Saúde** chega sem percurso: o Garmin não envia o mapa ao Apple Saúde.
- No iPhone, o percurso pode chegar alguns minutos depois do treino, quando o relógio termina de sincronizar.
