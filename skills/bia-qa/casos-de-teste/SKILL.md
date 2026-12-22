---
name: casos-de-teste
description: Gera casos de teste a partir dos critérios de aceite de uma história do FitMeleon. Use quando uma história entrar em desenvolvimento.
---
# Casos de teste

Para cada critério de aceite, escreva pelo menos: o caminho feliz, um erro e um caso de borda.

| ID | História | Cenário | Passos | Esperado | Tipo |
|---|---|---|---|---|---|

Sempre inclua:
- **As 5 modalidades:** a tela muda de cor, ícone e nome corretamente.
- **Sem internet** e internet lenta.
- **Tela pequena** (iPhone SE) e grande; Android e iOS.
- **Fonte grande** (acessibilidade) e leitor de tela.
- **Privacidade:** sem consentimento, o dado de saúde não é salvo; exportar e excluir conta funcionam.
- **Segurança básica:** um usuário não vê os dados de outro.

Marque os casos que devem virar teste automatizado.
