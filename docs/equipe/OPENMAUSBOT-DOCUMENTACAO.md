# OpenMausBot — o que aprendi na documentação

Nome oficial: **OpenMausBot** (antes "OpenGrokBot"; muita gente escreve "OpenMouseBot").
Repositório oficial: https://github.com/milind-soni/OpenMausBot · Licença Apache-2.0 · Site: mausbot.com

## Instalação
- **Mac:** OpenMausBot.dmg (Releases do GitHub), arrastar para Aplicativos.
- **Windows:** OpenMausBot-setup.exe. Sem assinatura digital: no SmartScreen, clique em "Mais informações" e depois em "Executar assim mesmo".
- **Ubuntu/Fedora:** .deb, .AppImage ou .rpm (beta).
- **Pré-requisito:** ter pelo menos um agente de IA instalado e logado: `claude` (Claude Code), `codex` ou Grok.
- **Dados locais:** a pasta `~/.openmausbot` guarda conversas, chaves, eventos e `config.json`.

## Conceitos
| Conceito | O que é |
|---|---|
| **Bot** | Cada funcionário. Aparece como um "contato" no chat, com personalidade, modelo, memória, computador e apps conectados próprios. Criado pela interface. |
| **Channel (sala)** | Grupo de trabalho com conversa, instruções compartilhadas, pasta de trabalho, regras de quem responde e lista de bots. |
| **Auto routing** | Na sala em modo Auto, a mensagem sem @ vai para o bot mais adequado. Na dúvida, vai para o **líder da sala**. |
| **Team package** | Uma equipe inteira em **um único arquivo Markdown**: cabeçalho YAML + playbook. Importado em *Teams → Import* (arquivo ou link do GitHub). Não leva senhas, memórias nem permissões. Rotinas chegam pausadas. |
| **Chief of Staff** | Bot coordenador que delega tarefas aos outros. É o papel da nossa PM. |

## Modelos
- **Padrão:** Claude e Codex rodam pelas CLIs locais e usam a sua assinatura (Claude Code / ChatGPT), não chave de API. O seletor de modelo fica no chat de cada bot e pode ser trocado no meio da conversa.
- **Outros provedores:** em `~/.openmausbot/config.json`, no bloco `"instances"`, com o driver `openai-compat` (Qwen, GLM, OpenRouter, LM Studio etc.).
- ⚠️ Se você criar o bloco `instances`, ele **substitui** a lista padrão. Inclua `"claude": { "driver": "claudeAgent" }` para não perder o Claude.

## Skills e ferramentas
- **Skills** são pastas com `SKILL.md`, gerenciadas em *Bot Settings → Skills* e chamadas com `/nome`. É possível importar de `~/.claude/skills`, `~/.codex/skills` e pastas do OpenClaw. Skills suspeitas entram desligadas.
- **Ferramentas nativas:** navegador, terminal e edição de arquivos (com cartões de aprovação Permitir/Negar), desktop Linux na nuvem (Boat, pago após o teste), controle do computador local (opcional) e VM local.
- **Apps:** mais de 500 apps via Composio (GitHub, Notion, Linear, Slack, Gmail…).
- **MCP:** *Plugins → MCP servers → Add server*. O acesso de cada bot fica em *Tools → Access → MCP servers*. É onde entra o Supabase, por exemplo.

## Segurança (importante para a LGPD)
- Comandos de terminal e edições de arquivo pedem aprovação em cartões.
- O app de desktop guarda as chaves no cofre do sistema. Na versão CLI/servidor, algumas chaves ficam em **texto puro** no `config.json`. Prefira o app de desktop.
- O app funciona localmente: se o computador desligar, as rotinas param.

## O que muda nos nossos arquivos
1. Os "SOULs" viram a **personalidade/instruções de cada bot**, colados na interface ao criar o bot.
2. O `CONTEXTO.md` vira as **instruções compartilhadas da sala** "FitMeleon".
3. A Lia (PM) é a **líder da sala**, com Auto routing ligado.
4. Modelos: "Opus" e "Sonnet" são escolhidos no seletor do bot, usando sua assinatura do Claude Code.
5. Dá para juntar tudo em **um team package** e importar a equipe de uma vez.

## O que não consegui confirmar
- **Arquivo de equipe:** o formato exato (FORMAT.md fica em github.com/milind-soni/openmausbot-teams). O projeto Pega Desconto resolveria isso.
- **Nome do arquivo de personalidade:** se existe um arquivo "soul" no disco. Só um blog de terceiros cita isso; a doc oficial diz que a personalidade é definida pela interface.
- **Ollama:** não aparece com esse nome na documentação oficial.
