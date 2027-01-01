# Ponte entre a VPS e o painel

Dois contêineres pequenos na VPS que conversam com o painel dos donos pelo Firebase:

- **`fitmeleon-ponte`** cuida da **Claude CLI**, que os donos usam para programar: mostra se ela está ligada e aplica o modelo e o esforço escolhidos na aba **IA**.
- **`fitmeleon-ia`** é o servidor da **IA do aplicativo**. Usa a API da Claude, com chave paga por uso. Monta e muda a dieta, analisa as fotos do prato e responde ao teste do painel.

**A CLI não responde às pessoas do app.** A CLI usa a assinatura de quem fez o login, e a Anthropic não permite usá-la para atender os usuários de um produto. A IA do aplicativo usa a API.

## Ligar

1. Publique as regras do banco e o painel: `npx firebase deploy --only firestore:rules,hosting`.
2. No painel, abra **IA** e toque em **Conectar a VPS**. Deixe a janela aberta: ela tem o comando e o código.
3. No terminal da VPS, como root, cole o comando:

```bash
curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/ponte/instalar.sh | bash
```

4. Quando ele pedir, cole o código e aperte Enter. O código não aparece na tela enquanto é colado.
5. Depois ele pede a chave da API. Crie uma em https://platform.claude.com/settings/keys, cole e aperte Enter. Ela também não aparece. Sem chave, aperte só Enter: o resto funciona, e a IA fica esperando.
6. No painel, a aba **IA** passa a dizer **IA conectada**. Faça uma pergunta em **Testar a IA**.

O instalador refaz o contêiner `claude-cli` com a mesma pasta do projeto. O login da Claude continua, porque fica no volume `claude-login`. Feche a CLI antes: uma conversa aberta é interrompida, e dá para voltar a ela com `claude --resume`.

A CLI abre como sempre:

```bash
docker exec -it claude-cli claude
```

## Depois

- **Atualizar a CLI e a ponte:** rode o mesmo comando e aperte Enter quando ele pedir o código.
- **Colocar ou trocar a chave da API:** rode o mesmo comando, aperte Enter no código e cole a chave nova.
- **IA sem resposta:** veja `docker logs --tail 20 fitmeleon-ia`. O registro diz o motivo, sem a pergunta nem a chave.
- **Trocar o modelo da CLI:** vale nas próximas conversas da CLI. Dentro dela, `/model` e `/effort` trocam só naquela conversa. **Automático** deixa a CLI decidir.
- **VPS sem sinal** no painel: veja `docker logs --tail 20 fitmeleon-ponte`.
- **Desconectar** no painel corta o acesso da VPS em até um minuto. A CLI continua funcionando, com o último modelo escolhido.
- **Remover da VPS:** `docker compose -f /opt/fitmeleon-ponte/docker-compose.yml down`. O login da Claude fica.

## O que protege

- **A chave da API fica em `/opt/fitmeleon-ponte/chave`**, e só o contêiner `fitmeleon-ia` a lê. Não vai para o painel, o banco, o app nem o repositório. A CLI não a vê, então programar não gasta o crédito da API.
- Se a chave vazar, apague-a no site da Anthropic e crie outra. Ponha lá também um limite de gasto por mês: o teto do painel depende deste servidor, o de lá não.
- A ponte não enxerga o login da Claude nem a pasta do projeto. Ela e a CLI só dividem o arquivo de ajustes, que a CLI não consegue mudar, e o de sinal, que a ponte não consegue mudar.
- O acesso dela no Firebase é uma conta própria, criada pelo painel. As regras só a deixam ler as escolhas da CLI e da IA e o teste do painel, e escrever o próprio sinal, o gasto e a resposta; no resto, vale o mesmo que uma conta comum e nova. Só uma VPS vale por vez: gerar outro código corta a anterior.
- O código fica em `/opt/fitmeleon-ponte/codigo`, só para leitura da ponte. Quem tem o código se passa pela VPS: se ele vazar, gere outro.
- Nenhuma porta é aberta na VPS.

## Os arquivos

`ponte.ts` é a ponte e `servidor.ts` é a IA; `claude.ts` faz o pedido à API e `ia.ts` tem as escolhas, os preços e os motivos de falha, com testes; `conta.ts` entra no Firebase; `cli.ts` tem as escolhas e o código, usados também pelo painel, com testes; `cli.Dockerfile` e `sinal.sh` são o contêiner da CLI; `instalar.sh` e `docker-compose.yml` rodam na VPS.

## A foto do prato

`prato.ts` tem a pergunta, o formato da resposta e a conferência; `servidor.ts` recebe a foto em `plates`, confere o limite do mês, pergunta e responde em `plateAnswers`. A foto é apagada logo depois.

- O modelo, o esforço, as fotos por mês e o teto de gasto ficam no painel, na aba **IA**.
- `alimentos.json` é a lista que a IA pode usar, e `valores.json`, as calorias, a porção máxima e o que cada alimento contém. Mudou `src/nutrition/food-list.ts` ou `fit.ts`? Refaça, ou o teste acusa:

```bash
node ferramentas/alimentos/para-a-ia.mts
```

- O registro nunca mostra a foto nem quem a mandou.

## A dieta

`dieta.ts` tem as instruções de como montar cada refeição, o formato da resposta e a conferência; `servidor.ts` recebe o pedido em `dietAsks` e responde em `dietAnswers`. O pedido é apagado logo depois.

- O que a pessoa não come nem entra na lista que a IA lê. A resposta ainda é conferida: alimento proibido, fora do lugar ou acima da porção máxima não passa.
- Se a resposta não serve, a IA tenta mais uma vez, com a lista do que errou. As duas contam no gasto; só a que chega à pessoa conta no limite dela.
- Assim que recebe, o servidor avisa o aplicativo, e manda cada refeição quando ela fica pronta. Um pedido novo ou cancelado interrompe o anterior. Cada tentativa tem prazo: em 140 segundos, no total, há resposta ou motivo.
- **A dieta só fica carregando?** `docker logs --tail 20 fitmeleon-ia` mostra `Dieta: pronta em N s` ou `Dieta: sem resposta (motivo)`. Sem nenhuma linha de dieta, a VPS está com um código antigo: rode a instalação de novo.
- O limite de dietas por mês fica no painel. Cada dieta dá direito a cinco mudanças.
- O registro nunca mostra o pedido nem de quem ele é.
