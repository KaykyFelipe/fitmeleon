# Equipe FitMeleon — SOULs, modelos e skills

Cole o `CONTEXTO.md` em todos os agentes (ou nas instruções da sala) e o SOUL de cada um (pasta `souls/`) no agente correspondente.

## Modelos recomendados

| Agente | Modelo | Por quê |
|---|---|---|
| Lia — PM (líder) | Claude Opus 5.5 | Coordena a equipe, planeja e toma decisões; precisa do raciocínio mais forte. |
| Rafael — Segurança/LGPD | Claude Opus 5.5 | Erro aqui custa caro (dados de saúde); análise cuidadosa. |
| Nina — Dev Mobile | Claude Sonnet 5.5 | Excelente em código, mais rápido e barato para muito volume. |
| Caio — Dev Back-end | Claude Sonnet 5.5 | Idem. Suba para Opus em tarefas difíceis (arquitetura, migrações). |
| Téo — Designer | Claude Sonnet 5.5 | Bom em UI e em gerar código de telas. Para imagens, use uma ferramenta de geração de imagem. |
| Bia — QA | Claude Sonnet 5.5 | Precisa ler código e achar falhas. Para tarefas repetitivas (checklists), Haiku 5.5 resolve. |

Dica de custo: comece todos em Sonnet, deixe só PM e Segurança em Opus, e acompanhe o gasto na primeira semana.

## Skills / ferramentas por agente

Os nomes exatos dependem do catálogo da plataforma; procure por estes recursos.

| Agente | Skills / ferramentas |
|---|---|
| Lia — PM | Gestão de tarefas (Trello, Linear, Notion ou GitHub Issues), documentos, comunicação com a equipe, leitura do repositório |
| Téo — Designer | Figma, geração de imagens, leitura e escrita de arquivos, verificação de contraste/acessibilidade |
| Nina — Dev Mobile | Git/GitHub, terminal (node, npm, Expo), leitura e escrita de código, documentação de bibliotecas, testes (Jest) |
| Caio — Dev Back-end | Git/GitHub, terminal, Supabase (CLI ou MCP), SQL/migrações, documentação de bibliotecas, testes |
| Rafael — Segurança/LGPD | Leitura do repositório, revisão de código de segurança, scanner de dependências (npm audit, Snyk ou Dependabot), busca de secrets (gitleaks), busca na web (ANPD, legislação), documentos |
| Bia — QA | Git/GitHub (revisão de PR), terminal, testes automatizados, navegador/emulador (Playwright, Expo), captura de tela |

## Permissões (importante)
- Ninguém publica nas lojas ou mexe em produção sem aprovação do fundador.
- Só Caio acessa o banco, e nunca o de produção com dados reais durante o desenvolvimento.
- Rafael e Bia podem ler tudo, mas não fazem merge.
- Segredos (chaves de API) ficam no cofre da plataforma, nunca no SOUL nem no código.

## Skills prontas (pasta `skills/` na raiz do repositório)

Cada skill é uma pasta com `SKILL.md`, no formato que o OpenMausBot importa. Em cada bot: *Bot Settings → Skills → importar a pasta*. Chame no chat com `/nome`.

| Agente | Skills |
|---|---|
| Lia — PM | `/escrever-historias` · `/planejar-ciclo` · `/relatorio-fundador` |
| Téo — Designer | `/design-system-fitmeleon` · `/checar-acessibilidade` · `/especificar-tela` |
| Nina — Dev Mobile | `/tarefa-mobile` · `/testes-mobile` |
| Caio — Dev Back-end | `/migracao-supabase` · `/direitos-do-titular` |
| Rafael — Segurança/LGPD | `/mapa-de-dados-lgpd` · `/revisao-seguranca` · `/resposta-incidente` |
| Bia — QA | `/casos-de-teste` · `/revisar-pr` · `/relatar-bug` |

As ferramentas externas (GitHub, Figma, Supabase, Notion/Linear) não são skills. Conecte-as em *Plugins → MCP servers* ou pela integração de apps (Composio) e libere em *Tools → Access* só para quem precisa.
