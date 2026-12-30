# Ponte entre a VPS e o painel

Um contêiner pequeno na VPS que conversa com o painel dos donos pelo Firebase. Hoje ele cuida da **Claude CLI**, que os donos usam para programar: mostra se ela está ligada e aplica o modelo e o esforço escolhidos na aba **IA**.

**Ele não coloca a CLI para responder às pessoas do app.** A CLI usa a assinatura de quem fez o login, e a Anthropic não permite usá-la para atender os usuários de um produto. A IA do aplicativo usa a API.

## Ligar

1. Publique as regras do banco e o painel: `npx firebase deploy --only firestore:rules,hosting`.
2. No painel, abra **IA** e toque em **Conectar a VPS**. Deixe a janela aberta: ela tem o comando e o código.
3. No terminal da VPS, como root, cole o comando:

```bash
curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/ponte/instalar.sh | bash
```

4. Quando ele pedir, cole o código e aperte Enter. O código não aparece na tela enquanto é colado.

O instalador refaz o contêiner `claude-cli` com a mesma pasta do projeto. O login da Claude continua, porque fica no volume `claude-login`. Feche a CLI antes: uma conversa aberta é interrompida, e dá para voltar a ela com `claude --resume`.

A CLI abre como sempre:

```bash
docker exec -it claude-cli claude
```

## Depois

- **Atualizar a CLI e a ponte:** rode o mesmo comando e aperte Enter quando ele pedir o código.
- **Trocar o modelo:** vale nas próximas conversas da CLI. Dentro dela, `/model` e `/effort` trocam só naquela conversa. **Automático** deixa a CLI decidir.
- **VPS sem sinal** no painel: veja `docker logs --tail 20 fitmeleon-ponte`.
- **Desconectar** no painel corta o acesso da VPS em até um minuto. A CLI continua funcionando, com o último modelo escolhido.
- **Remover da VPS:** `docker compose -f /opt/fitmeleon-ponte/docker-compose.yml down`. O login da Claude fica.

## O que protege

- A ponte não enxerga o login da Claude nem a pasta do projeto. Ela e a CLI só dividem o arquivo de ajustes, que a CLI não consegue mudar, e o de sinal, que a ponte não consegue mudar.
- O acesso dela no Firebase é uma conta própria, criada pelo painel. As regras só a deixam ler `panel/cli` e escrever `panel/bridgeState`; no resto, vale o mesmo que uma conta comum e nova. Só uma VPS vale por vez: gerar outro código corta a anterior.
- O código fica em `/opt/fitmeleon-ponte/codigo`, só para leitura da ponte. Quem tem o código se passa pela VPS: se ele vazar, gere outro.
- Nenhuma porta é aberta na VPS.

## Os arquivos

`ponte.ts` é o programa; `cli.ts` tem as escolhas e o código, usados também pelo painel, com testes; `cli.Dockerfile` e `sinal.sh` são o contêiner da CLI; `instalar.sh` e `docker-compose.yml` rodam na VPS.
